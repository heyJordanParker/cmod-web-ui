import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { z } from 'zod'
import { boardMessageSchema, threadSchema } from '../shared/board.js'
import { filesNamed, namedFile, type FoundFile, type NamedFile } from '../shared/file-names.js'
import { lineHolding, postHolding } from '../shared/held-words.js'
import { messageSchema } from '../shared/schemas.js'
import { accountNow } from './account.js'
import { app } from './callers.js'
import { call } from './cmod.js'
import { sessionOf } from './devices.js'
import { treeHere } from './files.js'
import { checkoutsNow } from './looks.js'
import type { Question, Results } from './search-worker.js'

const board = 'cmod/Board'

const mostThreads = 10

const mostConversations = 10

const questions = new Map<number, (results: Results) => void>()

let asking = 0

let worker: Worker | undefined

/** Asks the search worker, which keeps the index off the thread that answers every page. */
export function resultsFor(asked: Question, signal: AbortSignal): Promise<Results> {
  if (worker === undefined) {
    worker = new Worker(new URL('./search-worker.ts', import.meta.url).href)
    worker.onmessage = ({ data }: MessageEvent<{ readonly id: number; readonly results: Results }>) => {
      questions.get(data.id)?.(data.results)
      questions.delete(data.id)
    }
  }
  const id = ++asking
  return new Promise((resolve, reject) => {
    questions.set(id, resolve)
    worker!.postMessage({ id, asked })
    signal.addEventListener('abort', () => {
      if (!questions.delete(id)) return
      worker!.postMessage({ id })
      reject(new Error('The page asks for something else by now.'))
    })
  })
}

const matchesSchema = z.looseObject({ threads: z.array(z.looseObject({ message: boardMessageSchema.extend({ title: z.string() }), last: boardMessageSchema.nullable() })), near: z.array(z.string()).default([]) })

/** The threads that hold the words, and the words near them cmod found them by. */
export async function threadsWith(query: string) {
  const { threads, near } = await call(matchesSchema, board, 'threads', [app(), { text: query, limit: mostThreads }])
  return { threads: threads.map(({ message, last }) => ({ id: message.id, channel: message.channel, title: message.title, at: (last ?? message).createdAt })), near }
}

type Posts = z.infer<typeof threadSchema>['replies']

const readPosts = new Map<string, { readonly at: number; readonly posts: Promise<Posts> }>()

const heldMs = 60_000

/** A thread's posts, read once a minute, because each further word of a search finds mostly the same threads. */
function postsOf(id: string): Promise<Posts> {
  const now = Date.now()
  for (const [key, { at }] of readPosts) if (now - at > heldMs) readPosts.delete(key)
  const key = `${accountNow()} ${id}`
  const held = readPosts.get(key)
  if (held !== undefined) return held.posts
  const posts = call(threadSchema, board, 'thread', [app(), id]).then(({ message, replies }) => [message, ...replies])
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

type Listed = { readonly at: number; readonly files: readonly NamedFile[] }

const listed = new Map<string, Listed>()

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
