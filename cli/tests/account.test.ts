import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { actAs } from '../src/server/account.js'
import { webApp } from '../src/server/app.js'
import { serveAssets } from '../src/server/assets.js'
import { app, pressed, viewed } from '../src/server/callers.js'
import { answer, changed, heldAt, sendChanges } from '../src/server/held.js'
import { accountIn } from '../src/shared/account.js'

const served = webApp(serveAssets(new Map([['index.html', new Blob(['<!doctype html>'], { type: 'text/html' })], ['app.js', new Blob(['1'])]])))

const ask = (method: string, path: string, account?: string) =>
  served.request(`http://127.0.0.1${path}`, { method, headers: { host: '127.0.0.1', 'content-type': 'application/json', ...(account === undefined ? {} : { cookie: `cmod-web-ui-account=${encodeURIComponent(account)}` }) }, ...(method === 'GET' ? {} : { body: '{}' }) })

const safari = { origin: 'http://127.0.0.1', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)' }
const agentBrowser = { origin: 'http://127.0.0.1', 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36' }
const script = { 'user-agent': 'curl/8.7.1' }

const press = (from: Readonly<Record<string, string>>) => served.request('http://127.0.0.1/api/account', { method: 'POST', headers: { host: '127.0.0.1', ...from } })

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

  test('a request the server can not read is refused with the reason in words', async () => {
    const refused = await ask('POST', '/api/board/threads', 'person')
    expect([refused.status, ((await refused.json()) as { error: string }).error]).toEqual([400, expect.stringMatching(/^channel: .*string.*; text: /)])
  })

  test('one press signs a browser in, each page it opens keeps it so, and "Sign out" makes it a guest', async () => {
    const signed = (await press(safari)).headers.get('set-cookie') ?? ''
    expect(accountIn(signed.split(';')[0] ?? '')).toBe('person')
    const page = await ask('GET', '/board', 'person')
    expect([page.headers.get('set-cookie')?.split(';')[0], page.headers.get('content-type'), await page.text()]).toEqual([signed.split(';')[0], 'text/html;charset=utf-8', '<!doctype html>'])
    expect((await ask('GET', '/board')).headers.get('set-cookie')).toBeNull()
    expect((await ask('DELETE', '/api/account', 'person')).headers.get('set-cookie')).toContain('Max-Age=0')
  })
})

describe('the press of an agent on "Sign in as Jordan"', () => {
  const port = process.env['CMOD_WEB_UI_PORT']
  beforeAll(() => void delete process.env['CMOD_WEB_UI_PORT'])
  afterAll(() => void (port === undefined ? delete process.env['CMOD_WEB_UI_PORT'] : (process.env['CMOD_WEB_UI_PORT'] = port)))

  test('the live app refuses it, signs nobody in, and names the link of a test user', async () => {
    for (const agent of [agentBrowser, script]) {
      const refused = await press(agent)
      expect([refused.status, refused.headers.get('set-cookie')]).toEqual([403, null])
      expect(await refused.text()).toContain('/sign-in/test+<name>')
    }
  })

  test('a development copy takes it, so its own checks can sign in', async () => {
    process.env['CMOD_WEB_UI_PORT'] = '47300'
    for (const agent of [agentBrowser, script]) expect((await press(agent)).headers.get('set-cookie')).toContain('=person')
    delete process.env['CMOD_WEB_UI_PORT']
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
