import { mkdirSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { z } from 'zod'
import { filesNamed, namedFile, type FoundFile, type NamedFile } from '../shared/file-names.js'
import { lineHolding, postHolding } from '../shared/held-words.js'
import { heldLines, partsOf, type AskedPlaces, type FilePlaces, type Places, type ThreadPlaces } from '../shared/places.js'
import { messageSchema } from '../shared/schemas.js'
import { accountNow } from './account.js'
import { app } from './callers.js'
import { call, cmodStore } from './cmod.js'
import { sessionOf } from './devices.js'
import type { FromWorker, ToWorker } from './file-worker.js'
import { treeHere } from './files.js'
import { checkoutsNow } from './looks.js'

const board = 'cmod/Board'

const mostThreads = 10

const mostConversations = 10

const foundSchema = z.object({ id: z.string(), channel: z.string(), title: z.string(), createdAt: z.string() })

const matchesSchema = z.object({ older: z.string().nullable(), threads: z.array(z.object({ message: foundSchema, last: z.object({ createdAt: z.string() }).nullable() })), near: z.array(z.string()).default([]) })

/** The threads that hold the words, and the words near them cmod found them by. */
export async function threadsWith(query: string) {
  const { threads, near } = await call(matchesSchema, board, 'threads', [app(), { text: query, limit: mostThreads }])
  return { threads: threads.map(({ message, last }) => ({ id: message.id, channel: message.channel, title: message.title, at: (last ?? message).createdAt })), near }
}

/** Only what a search reads of a post, because checking all of a long thread takes longer than the search. */
const postSchema = z.object({ id: z.string(), text: z.string(), createdAt: z.string(), deleted: z.boolean(), by: z.object({ actor: z.string() }) })

const postsSchema = z.object({ message: postSchema, replies: z.array(postSchema) })

type Posts = z.infer<typeof postsSchema>['replies']

const readPosts = new Map<string, { readonly at: number; readonly posts: Promise<Posts> }>()

const heldMs = 60_000

/** A thread's posts, read once a minute, because each further word of a search finds mostly the same threads. */
function postsOf(id: string): Promise<Posts> {
  const now = Date.now()
  for (const [key, { at }] of readPosts) if (now - at > heldMs) readPosts.delete(key)
  const key = `${accountNow()} ${id}`
  const held = readPosts.get(key)
  if (held !== undefined) return held.posts
  const posts = call(postsSchema, board, 'thread', [app(), id]).then(({ message, replies }) => [message, ...replies])
  readPosts.set(key, { at: now, posts })
  posts.catch(() => readPosts.delete(key))
  return posts
}

/** The post to open in each thread cmod found, with its line that holds the words. */
export const linesWith = async (threads: readonly string[], query: string, near: readonly string[]) =>
  Object.fromEntries(
    await Promise.all(
      threads.map(async (id) => {
        return [id, postHolding(await postsOf(id), query, near) ?? { post: id, line: '' }] as const
      }),
    ),
  )

/** As many as the panel shows at once, because each is read whole for its lines. The next page comes as the person scrolls. */
const threadsAPage = 6

/** One page of the threads that hold a search, each with every post that holds the most of it. It goes on until the page is full, because a channel or Match Case leaves some out. */
export async function placesInPosts(asked: AskedPlaces, from: string | undefined, signal: AbortSignal): Promise<Places<ThreadPlaces>> {
  const [inside, outside] = [partsOf(asked.within), partsOf(asked.without)].map((parts) => parts.map((part) => part.replace(/^[#@]/, '')))
  const isIn = (channel: string) => (inside!.length === 0 || inside!.includes(channel)) && !outside!.includes(channel)
  const groups: ThreadPlaces[] = []
  const words = new Set<string>()
  let before = from
  do {
    const { threads, near, older } = await call(matchesSchema, board, 'threads', [app(), { text: asked.text, limit: threadsAPage, ...(inside!.length === 1 ? { channel: inside![0] } : {}), ...(before === undefined ? {} : { before }) }])
    signal.throwIfAborted()
    const found = await Promise.all(
      threads.filter(({ message }) => isIn(message.channel)).map(async ({ message, last }): Promise<ThreadPlaces | undefined> => {
        const held = (await postsOf(message.id)).filter(({ deleted }) => !deleted).map((post) => ({ post, ...heldLines(post.text, { ...asked, near }) }))
        const most = Math.max(...held.map((each) => each.held))
        if (most === 0) return undefined
        return { thread: message.id, channel: message.channel, title: message.title, at: (last ?? message).createdAt, posts: held.filter((each) => each.held === most).map(({ post, lines }) => ({ post: post.id, author: post.by.actor, held: lines[0]! })).reverse() }
      }),
    )
    groups.push(...found.filter((each) => each !== undefined))
    for (const word of near) words.add(word)
    before = older ?? undefined
  } while (groups.length < threadsAPage && before !== undefined)
  return { groups, near: [...words], count: null, next: before ?? null }
}

const waiting = new Map<number, { readonly resolve: (places: Places<FilePlaces>) => void; readonly reject: (error: Error) => void }>()

let asking = 0

let reading: Promise<void> | undefined

let readTo = 0

const workers = new Map<'reads' | 'searches', Worker>()

/** One worker searches the files, because a search would stop the thread that answers every page. Another reads the changed ones, so no search waits for that. */
function fileWorker(does: 'reads' | 'searches'): Worker {
  const running = workers.get(does)
  if (running !== undefined) return running
  const folder = `${cmodStore}/data/cmod-web-ui`
  mkdirSync(folder, { recursive: true })
  const worker = new Worker(new URL('./file-worker.ts', import.meta.url).href)
  workers.set(does, worker)
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if ('isRead' in data) return void onRead?.(data.problem)
    if (data.answer !== undefined) waiting.get(data.id)?.resolve(data.answer)
    else waiting.get(data.id)?.reject(new Error(data.problem))
    waiting.delete(data.id)
  }
  worker.onerror = ({ message }) => {
    workers.delete(does)
    if (does === 'reads') onRead?.(message)
    else for (const [id, { reject }] of waiting) (waiting.delete(id), reject(new Error(message)))
  }
  worker.postMessage({ open: `${folder}/files.sqlite` } satisfies ToWorker)
  return worker
}

let onRead: ((problem: string | undefined) => void) | undefined

/** Reads the files that changed into the index, in the background and at most once a minute. A search meanwhile uses what is there. */
export function readFiles(): void {
  if (reading !== undefined || Date.now() - readTo < 60_000) return
  reading = (async () => {
    const roots = [...new Set((await checkoutsNow()).values())].filter((root) => root !== homedir())
    const problem = await new Promise<string | undefined>((resolve) => {
      onRead = resolve
      fileWorker('reads').postMessage({ roots } satisfies ToWorker)
    })
    if (problem !== undefined) throw new Error(problem)
  })()
    .catch((error: unknown) => console.error(`cmod-web-ui could not read the files it searches: ${error instanceof Error ? error.message : String(error)}`))
    .finally(() => {
      reading = undefined
      readTo = Date.now()
    })
}

/** One page of the files that hold a search. Once the page asks for something else, the worker leaves it out. */
export function placesInFiles(asked: AskedPlaces, from: string | undefined, signal: AbortSignal): Promise<Places<FilePlaces>> {
  readFiles()
  const id = ++asking
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    const searcher = fileWorker('searches')
    searcher.postMessage({ id, asked, from: Number(from ?? 0) } satisfies ToWorker)
    signal.addEventListener('abort', () => {
      if (!waiting.delete(id)) return
      searcher.postMessage({ drop: id } satisfies ToWorker)
      reject(new Error('The page asks for something else by now.'))
    })
  })
}

type ListedAt = { readonly at: number; readonly files: readonly NamedFile[] }

const listed = new Map<string, ListedAt>()

const changedAt = (root: string) => stat(`${root}/.git/index`).then(({ mtimeMs }) => mtimeMs, () => 0)

let listing: Promise<void> | undefined

/** Lists the files of each checkout whose index changed since, one checkout at a time, because they are many. */
async function listFiles(): Promise<void> {
  const roots = new Set((await checkoutsNow()).values())
  roots.delete(homedir())
  for (const root of listed.keys()) if (!roots.has(root)) listed.delete(root)
  for (const root of roots) {
    const at = await changedAt(root)
    if (listed.get(root)?.at === at) continue
    listed.set(root, { at, files: (await treeHere(root)).files.filter((inside) => !inside.endsWith('/')).map((inside) => namedFile(root, inside)) })
  }
}

/** Reads the file names again in the background. A search meanwhile uses what is there. */
export const readFileNames = (): void => {
  listing ??= listFiles()
    .catch((error: unknown) => console.error(`cmod-web-ui could not list the files of the repositories: ${error instanceof Error ? error.message : String(error)}`))
    .finally(() => {
      listing = undefined
    })
}

export function filesWith(query: string): FoundFile[] {
  readFileNames()
  return filesNamed([...listed.values()].flatMap(({ files }) => files), query)
}

const hitSchema = messageSchema.extend({ session: z.string(), near: z.array(z.string()).default([]) })

/** The conversations that hold the words, each at its best message. */
export async function messagesWith(query: string) {
  const hits = await call(z.array(hitSchema), 'cmod/Sessions', 'search', [query, { everyProject: true, limit: 40 }])
  const best = new Map<string, z.infer<typeof hitSchema>>()
  for (const hit of hits) if (hit.text !== undefined && hit.text.trim() !== '' && !best.has(hit.session)) best.set(hit.session, hit)
  const found = await Promise.all(
    [...best.values()].slice(0, mostConversations).map(async ({ id, session, at, near, text = '' }) => {
      const title = await sessionOf(session).then((each) => each.title, () => undefined)
      return title === undefined ? [] : [{ id, session, title, at, near, line: lineHolding(text, query, near) || (text.trim().split('\n')[0] ?? '') }]
    }),
  )
  return found.flat()
}
