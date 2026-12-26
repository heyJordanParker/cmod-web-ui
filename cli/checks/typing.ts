/** Types Jordan's own posts into this build before a release, over the live Board, and writes nothing there. It refuses the release when a letter throws or holds the page. */
import { loadavg } from 'node:os'
import { accountCookie, person } from '../src/shared/account.js'
import type { Known } from '../src/shared/known.js'
import type { ReadGiven, ReadResult } from './letters.js'

type Post = { readonly text: string; readonly by: { readonly actor: string } }
type Threads = { readonly list: { readonly threads: readonly { readonly replies: number; readonly message: { readonly id: string; readonly channel: string; readonly text: string; readonly createdAt: string; readonly labels: Readonly<Record<string, string>> } }[] } }

const mostWork = 100
const lettersInRun = 150
const faults: string[] = []
const report: string[] = []
const began = Date.now()
const done = (what: string) => report.push(`${what} ended after ${Math.round((Date.now() - began) / 1000)} s.`)

const app = Bun.spawn(['bun', 'src/main.ts', 'serve'], { cwd: `${import.meta.dir}/..`, env: { ...process.env, CMOD_MOD: 'cmod-web-ui', CMOD_PROGRAM: 'cmod-web-ui-check', CMOD_WEB_UI_PORT: '47430' }, stdout: 'ignore', stderr: 'ignore' })
const live = 'http://127.0.0.1:47430'
const json = async <Answer>(path: string): Promise<Answer> => (await (await fetch(live + path)).json()) as Answer
const answers = async (): Promise<boolean> => {
  for (const end = Date.now() + 30_000; Date.now() < end; ) if (await fetch(`${live}/version.json`).then(({ ok }) => ok, () => Bun.sleep(100).then(() => false))) return true
  return false
}

const postsOf = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(postsOf)
  if (value === null || typeof value !== 'object') return []
  const post = value as Partial<Post>
  return [...(typeof post.text === 'string' && post.by?.actor === 'person' ? [post.text] : []), ...Object.values(value).flatMap(postsOf)]
}

const readEachLetter = (given: ReadGiven): Promise<ReadResult> => {
  const reader = new Worker(new URL('./letters.ts', import.meta.url).href)
  return new Promise<ReadResult>((resolve, reject) => {
    reader.onmessage = ({ data }: MessageEvent<ReadResult>) => (reader.terminate(), resolve(data))
    reader.onerror = ({ message }) => reject(new Error(message))
    reader.postMessage(given)
  })
}

/** The app with a long thread that can get a new reply each second, signed in as Jordan. Drafts stay here, and every other write is refused. */
function serveBusy(thread: string, channel: string) {
  const state = { isBusy: false, count: 0 }
  const drafts: Record<string, unknown> = {}
  let last: Record<string, unknown> | undefined
  const reply = (index: number) => ({ ...last, id: `${thread}-x${index}`, replyTo: thread, text: `Run ${index} is done. ${String(last?.['text'])}` })
  const server = Bun.serve({
    port: 0,
    idleTimeout: 0,
    fetch: async (request) => {
      const { pathname, search } = new URL(request.url)
      if (pathname === '/api/drafts' && request.method === 'PUT') {
        const { key, ...draft } = (await request.json()) as { readonly key: string }
        drafts[key] = draft
        return Response.json({ ok: true })
      }
      if (pathname === '/api/drafts') return Response.json(drafts, { headers: { 'x-number': '0' } })
      if (request.method !== 'GET') return Response.json({ error: 'the check writes nothing' }, { status: 403 })
      if (pathname === `/api/board/threads/${thread}`) {
        const answer = await json<{ readonly linked: unknown; readonly sizes: unknown; readonly thread: { readonly replies: readonly Record<string, unknown>[] } }>(pathname)
        last = answer.thread.replies.at(-1)
        const made = Array.from({ length: state.count }, (_, index) => reply(index))
        return Response.json({ ...answer, at: state.count, number: 0, thread: { ...answer.thread, replies: [...answer.thread.replies, ...made] } })
      }
      const got = await fetch(live + pathname + search, { headers: request.headers, decompress: false } as RequestInit)
      if (!pathname.startsWith('/api/')) got.headers.append('set-cookie', `${accountCookie}=${person}; Path=/`)
      if (pathname !== '/api/events') return new Response(got.body, { status: got.status, headers: got.headers })
      const encoder = new TextEncoder()
      const decoder = new TextDecoder()
      let waiting = ''
      let timer: Timer | undefined
      const news = new TransformStream<Uint8Array, Uint8Array>({
        start: (stream) => {
          timer = setInterval(() => {
            if (!state.isBusy || last === undefined) return
            const events = [{ type: 'board', event: 'message.posted', channel, thread }, { type: 'rows', list: `thread ${thread}`, at: ++state.count, number: 0, rows: [reply(state.count - 1)], gone: [] }]
            try {
              for (const event of events) stream.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
            } catch {
              clearInterval(timer)
            }
          }, 1000)
        },
        // At rest only the pings and the first event go through, because the live Board gets news all the time.
        transform: (chunk, stream) => {
          const events = (waiting + decoder.decode(chunk, { stream: true })).split('\n\n')
          waiting = events.pop()!
          for (const event of events) if (state.isBusy || !event.includes('data: {') || event.includes('"type":"held"')) stream.enqueue(encoder.encode(`${event}\n\n`))
        },
        flush: () => clearInterval(timer),
      })
      return new Response(got.body!.pipeThrough(news), { headers: got.headers })
    },
  })
  return { address: `http://127.0.0.1:${server.port}`, state, stop: () => server.stop(true) }
}

type Page = { readonly cdp: (method: string, params?: object) => Promise<Record<string, any>>; readonly js: (expression: string) => Promise<unknown>; readonly errors: string[]; readonly close: () => Promise<unknown> }

async function openPage(url: string): Promise<Page> {
  const session = `typing-check-${process.pid}`
  const browser = async (...given: string[]) => (await new Response(Bun.spawn(['agent-browser', '--session', session, ...given], { stderr: 'ignore' }).stdout).text()).trim()
  await browser('open', 'about:blank')
  await browser('set', 'viewport', '1500', '1000')
  const socket = new WebSocket(/ws\S+/.exec(await browser('get', 'cdp-url'))![0])
  await new Promise((resolve) => (socket.onopen = resolve))
  const waiting = new Map<number, (result: Record<string, any>) => void>()
  const errors: string[] = []
  let sent = 0
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(String(data))
    if (method === 'Runtime.exceptionThrown') errors.push(String(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text).slice(0, 300))
    waiting.get(id)?.(result ?? { error })
    waiting.delete(id)
  }
  const send = (method: string, params: object, sessionId?: string) => new Promise<Record<string, any>>((resolve) => (waiting.set(++sent, resolve), socket.send(JSON.stringify({ id: sent, method, params, sessionId }))))
  const target = (await send('Target.getTargets', {}))['targetInfos'].findLast(({ type }: { readonly type: string }) => type === 'page')
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true })
  const cdp = (method: string, params: object = {}) => send(method, params, sessionId)
  for (const domain of ['Runtime.enable', 'Page.enable', 'Page.bringToFront']) await cdp(domain)
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true })
  await cdp('Performance.enable', { timeDomain: 'threadTicks' })
  await cdp('Page.navigate', { url })
  return { cdp, errors, js: async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))['result']?.value, close: () => browser('close') }
}

const drawnNext = 'new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))'
const until = (test: string, most = 30_000) => `new Promise((resolve) => { const end = Date.now() + ${most}; const look = () => ${test} ? resolve(true) : Date.now() > end ? resolve(false) : setTimeout(look, 50); look() })`

async function typeIn(page: Page, thread: string, posts: readonly string[], state: { isBusy: boolean }): Promise<void> {
  const box = `document.querySelector('form[data-draft="thread:${thread}"] .message-box[contenteditable]')`
  if ((await page.js(until(`${box} !== null && document.querySelectorAll('[data-message-id]').length > 3`))) !== true) return void faults.push(`The thread and its message box did not open within 30 seconds: ${String(await page.js(`location.href + ' ' + (${box} !== null) + ' ' + document.querySelectorAll('[data-message-id]').length`))}`)
  const work = async () => Number((await page.cdp('Performance.getMetrics'))['metrics'].find(({ name }: { readonly name: string }) => name === 'TaskDuration').value) * 1000
  const empty = async () => {
    await page.js(`${box}.focus()`)
    await page.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 4, commands: ['selectAll'] })
    await page.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
  }
  for (const isBusy of [false, true]) {
    state.isBusy = isBusy
    const where = isBusy ? 'under a new reply each second' : 'in a resting thread'
    const most = isBusy ? Math.floor(lettersInRun / 50) : 0
    const runs: number[][] = []
    const typeOnce = async (post: string): Promise<number[]> => {
      await empty()
      const took: number[] = []
      for (const letter of post.slice(0, lettersInRun)) {
        const before = await work()
        await page.cdp('Input.insertText', { text: letter === '\n' ? ' ' : letter })
        await page.js(drawnNext)
        took.push(Math.round((await work()) - before))
      }
      return took
    }
    for (const post of posts) {
      const first = await typeOnce(post)
      // At rest, a letter that is slow itself is slow again. What the browser does meanwhile, such as freeing memory, falls on another one.
      const again = !isBusy && first.some((took) => took > mostWork) ? await typeOnce(post) : first
      const took = first.map((each, index) => Math.min(each, again[index]!))
      runs.push(took.toSorted((a, b) => a - b))
      if ((await page.js(`${box} !== null`)) !== true) return void faults.push(`The message box broke ${where}, while "${post.slice(0, 60)}" was typed.`)
    }
    const slow = runs.map((run) => run.filter((took) => took > mostWork).length)
    report.push(`Letters ${where}, in ${runs.length} runs: ${runs.map((run) => `${run[run.length >> 1]} ms at the median, ${run.at(-1)} ms at worst`).join('; ')}.`)
    if (slow.filter((count) => count > most).length >= 2) faults.push(`Letters over ${mostWork} ms of work ${where}: ${slow.join(', ')} of ${lettersInRun} in each run. At most ${most} may be.`)
  }
  state.isBusy = false
  await empty()
  const held = `JSON.parse(localStorage.getItem('cmod-web-ui:draft:thread:${thread}')).text`
  const expects = async (what: string, words: string) => {
    if ((await page.js(until(`${held} === ${JSON.stringify(words)}`, 3000))) !== true) faults.push(`${what} left "${String(await page.js(held))}" in the box, and not "${words}".`)
  }
  for (const part of ['s', 'swi', 'swiped']) await page.cdp('Input.imeSetComposition', { text: part, selectionStart: part.length, selectionEnd: part.length })
  await page.cdp('Input.insertText', { text: 'swiped' })
  await page.cdp('Input.insertText', { text: ' teh' })
  await expects('A swiped word', 'swiped teh')
  await page.js(`(() => { const line = ${box}.querySelector('p').firstChild; getSelection().setBaseAndExtent(line, 7, line, 10) })()`)
  await page.cdp('Input.insertText', { text: 'the' })
  await expects('A corrected word', 'swiped the')
}

try {
  if (!(await answers())) throw new Error('This build does not start. Run `bun run build:app` first.')
  const read = Bun.spawnSync(['cmod', 'board', 'read', '--by', 'jordan', '--limit', '500', '--json'])
  const posts = [...new Set(postsOf(JSON.parse(read.stdout.toString())))]
  const [names, { list }] = await Promise.all([json<Known['names']>('/api/board/names'), json<Threads>('/api/board/threads')])
  const threads = list.threads.map(({ message }) => ({ id: message.id, channel: message.channel, title: message.text.split('\n', 1)[0]!, at: message.createdAt, stage: message.labels['stage'] }))
  if (posts.length === 0 || names.length === 0) throw new Error('The Board gave no posts or no names to type.')
  const known: Known = { names, sessions: [], channels: [...new Set(threads.map(({ channel }) => channel))], threads }
  const readers = Array.from({ length: 3 }, (_, part) => readEachLetter({ posts: posts.filter((_post, index) => index % 3 === part), known }))
  const long = list.threads.filter(({ replies }) => replies > 100).toSorted((a, b) => a.replies - b.replies)[0]
  if (long === undefined) throw new Error('No thread holds over 100 replies to type under.')
  const strange = (text: string) => text.slice(0, lettersInRun).replace(/[\p{L}\p{N} ]/gu, '').length
  const typed = [posts.toSorted((a, b) => b.length - a.length)[0]!, ...posts.filter(({ length }) => length >= lettersInRun).toSorted((a, b) => strange(b) - strange(a)).slice(0, 2)]
  const { id, channel } = long.message
  const busy = serveBusy(id, channel)
  const page = await openPage(`${busy.address}/board?channel=${channel}&thread=${id}`)
  await typeIn(page, id, typed, busy.state)
  done('Typing')
  for (const { letters, slowest, faults: thrown } of await Promise.all(readers)) {
    report.push(`${letters} letters of your posts read. The slowest took ${Math.round(slowest)} ms.`)
    faults.push(...thrown)
  }
  done('Reading')
  faults.push(...page.errors.map((error) => `The page threw: ${error}`))
  await page.close()
  busy.stop()
} catch (error) {
  faults.push(error instanceof Error ? error.message : String(error))
} finally {
  app.kill()
}

for (const line of report) console.log(line)
console.log(`The Mac's load is ${Math.round(loadavg()[0]!)}.`)
for (const fault of faults) console.error(`FAILED: ${fault}`)
process.exit(faults.length === 0 ? 0 : 1)
