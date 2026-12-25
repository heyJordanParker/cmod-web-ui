import { z } from 'zod'
import { inboxPageSchema, threadSchema, threadsSchema, type BoardThreads, type ReadMark } from '../shared/board.js'
import { newIn } from '../shared/tree.js'
import { perAccount } from './account.js'
import { app, viewed } from './callers.js'
import { call } from './cmod.js'

const board = 'cmod/Board'

/** Each unread thread's new posts, until it or what was read in it changes. */
const known = perAccount(() => new Map<string, Promise<readonly string[]>>())

/** Reads this many threads at once. */
const atOnce = 8

/** Forgets what is new in this thread, or in every thread. */
export function forgetMarks(thread?: string): void {
  for (const marks of known.all()) thread === undefined ? marks.clear() : marks.delete(thread)
}

function newOf(thread: string): Promise<readonly string[]> {
  const marks = known.now()
  const before = marks.get(thread)
  if (before !== undefined) return before
  const reading = call(threadSchema, board, 'thread', [app(), thread]).then(newIn)
  marks.set(thread, reading)
  reading.catch(() => marks.get(thread) === reading && marks.delete(thread))
  return reading
}

async function unreadThreads(): Promise<BoardThreads['threads']> {
  const threads: BoardThreads['threads'] = []
  for (let before: string | undefined; ; ) {
    const page = await call(threadsSchema, board, 'threads', [app(), { unread: true, limit: 500, ...(before === undefined ? {} : { before }) }])
    threads.push(...page.threads)
    if (page.older === null) return threads
    before = page.older
  }
}

async function snoozedThreads(): Promise<z.infer<typeof inboxPageSchema>['items']> {
  const items: z.infer<typeof inboxPageSchema>['items'] = []
  for (let before: string | undefined; ; ) {
    const page = await call(inboxPageSchema, board, 'inboxItems', [app(), { limit: 500, snoozed: true, ...(before === undefined ? {} : { before }) }])
    items.push(...page.items)
    if (page.older === null) return items
    before = page.older
  }
}

/** The threads that hold a new post the person sees as they open them, and the ones they snoozed. */
export async function readMarks(): Promise<ReadMark[]> {
  const [threads, items] = await Promise.all([unreadThreads(), snoozedThreads()])
  const marks = new Map<string, ReadMark>(items.map(({ thread, snoozed, first }) => [thread, { thread, channel: first?.channel ?? '', unread: 0, unreadFrom: null, snoozed }]))
  for (let from = 0; from < threads.length; from += atOnce) {
    const some = threads.slice(from, from + atOnce)
    for (const [index, posts] of (await Promise.all(some.map(({ message }) => newOf(message.id)))).entries()) {
      const { id, channel } = some[index]!.message
      if (posts[0] !== undefined) marks.set(id, { thread: id, channel, unread: posts.length, unreadFrom: posts[0], snoozed: marks.get(id)?.snoozed ?? null })
    }
  }
  return [...marks.values()]
}

/** Reads exactly these posts. The thread's row in Activity stays as it is. */
export const readPosts = (posts: readonly string[]): Promise<unknown> => call(z.unknown(), board, 'inboxMarkPosts', [viewed(), posts])

/** Reads a whole thread, its folded replies too. */
export const readThread = (thread: string): Promise<unknown> => call(z.unknown(), board, 'inboxMark', [viewed(), thread])
