import { afterEach, describe, expect, test } from 'bun:test'
import { actAs } from '../src/server/account.js'
import { webApp } from '../src/server/app.js'
import { serveAssets } from '../src/server/assets.js'
import { app, pressed, viewed } from '../src/server/callers.js'
import { answer, changed, heldAt, sendChanges } from '../src/server/held.js'
import { accountIn } from '../src/shared/account.js'

const served = webApp(serveAssets(new Map([['index.html', new Blob(['<!doctype html>'], { type: 'text/html' })], ['app.js', new Blob(['1'])]])))

const ask = (method: string, path: string, account?: string) =>
  served.request(`http://127.0.0.1${path}`, { method, headers: { host: '127.0.0.1', 'content-type': 'application/json', ...(account === undefined ? {} : { cookie: `cmod-web-ui-account=${encodeURIComponent(account)}` }) }, ...(method === 'GET' ? {} : { body: '{}' }) })

/** Each route the app has that changes something, with a value in the place of each parameter. */
const writes = served.routes.filter(({ method, path }) => !['GET', 'ALL'].includes(method) && path.startsWith('/api/') && !['/api/account', '/api/faults'].includes(path)).map(({ method, path }) => [method, path.replace(/:\w+/g, 'x')] as const)

describe('who a browser is', () => {
  test('a guest is refused every write there is', async () => {
    expect(writes.length).toBeGreaterThan(40)
    for (const [method, path] of writes) expect([method, path, (await ask(method, path)).status]).toEqual([method, path, 401])
    expect((await ask('POST', '/api/anything-new')).status).toBe(401)
  })

  test('a test user is refused every write outside its own Board, drafts, picks, and sidebar, also on a route added later', async () => {
    const real = writes.filter(([, path]) => /^\/api\/(sessions|machines|mods|usage|instructions|agents\/order)/.test(path))
    expect(real.length).toBeGreaterThan(15)
    for (const [method, path] of [...real, ['POST', '/api/anything-new'] as const]) expect([path, (await ask(method, path, 'test+probe')).status]).toEqual([path, 403])
    const started = await served.request('http://127.0.0.1/api/board/directs', { method: 'POST', headers: { host: '127.0.0.1', 'content-type': 'application/json', cookie: 'cmod-web-ui-account=test%2Bprobe' }, body: '{"agentType":"explorer","project":null}' })
    expect(started.status).toBe(403)
  })

  test('the person is let through to the route, which reads what they sent', async () => {
    expect((await ask('POST', '/api/board/threads', 'person')).status).toBe(400)
    expect((await ask('POST', '/api/board/threads', 'someone')).status).toBe(401)
  })

  test('one press signs a browser in, each page it opens keeps it so, and "Sign out" makes it a guest', async () => {
    const signed = (await ask('POST', '/api/account')).headers.get('set-cookie') ?? ''
    expect(accountIn(signed.split(';')[0] ?? '')).toBe('person')
    const page = await ask('GET', '/board', 'person')
    expect([page.headers.get('set-cookie')?.split(';')[0], page.headers.get('content-type'), await page.text()]).toEqual([signed.split(';')[0], 'text/html;charset=utf-8', '<!doctype html>'])
    expect((await ask('GET', '/board')).headers.get('set-cookie')).toBeNull()
    expect((await ask('DELETE', '/api/account', 'person')).headers.get('set-cookie')).toContain('Max-Age=0')
  })
})

describe('what the server does for an account', () => {
  afterEach(() => {
    sendChanges(() => undefined, () => false)
    changed(() => true)
  })

  test('the Board gets the test user for each act of theirs, and the person with the act for one of his', () => {
    expect([app(), pressed(), viewed()]).toEqual([{ account: 'app+web' }, { account: 'person', by: 'press' }, { account: 'person', by: 'view' }])
    expect(actAs('test+probe', () => [app(), pressed(), viewed()])).toEqual([{ account: 'test+probe' }, { account: 'test+probe' }, { account: 'test+probe' }])
  })

  test('each account has its own lists, and a change of one reaches its own pages alone', async () => {
    const got: unknown[] = []
    const sent = new Promise<void>((done) => sendChanges((event, account) => void (event.type === 'rows' && got.push([account, event.rows]) && done()), () => true))
    let own = [{ thread: 'a' }]
    await answer('activity', async () => [{ thread: 'real' }])
    const theirs = await actAs('test+probe', () => answer('activity', async () => own))
    expect(theirs.list).toEqual([{ thread: 'a' }])
    own = [{ thread: 'a' }, { thread: 'b' }]
    changed((list) => list === 'activity')
    await sent
    expect(got).toEqual([['test+probe', [{ thread: 'b' }]]])
    expect(heldAt()['activity']?.at).not.toBe(actAs('test+probe', () => heldAt())['activity']?.at)
  })
})
