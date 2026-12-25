import { threadSchema, type BoardMessage, type BoardThread } from '../shared/board.js'
import { perAccount } from './account.js'
import { app } from './callers.js'
import { call } from './cmod.js'

/** A post by its id, and the thread it stands in. */
export type Post = { readonly post: BoardMessage; readonly thread: BoardMessage }

/** How many posts are kept. One more drops the one asked for longest ago. */
const mostKept = 2_000

const posts = perAccount(() => new Map<string, Post>())

const rootOf = (id: string): string => (id.startsWith('th_') ? (id.split('-')[0] ?? id) : id)

function keep(id: string, post: Post): void {
  const kept = posts.now()
  kept.delete(id)
  kept.set(id, post)
  for (const oldest of [...kept.keys()].slice(0, Math.max(0, kept.size - mostKept))) kept.delete(oldest)
}

/** Reads each thread once, however many of its posts are asked for. A post that is gone is left out. */
export async function postsOf(ids: readonly string[]): Promise<Record<string, Post>> {
  const kept = posts.now()
  const missing = new Map<string, string[]>()
  for (const id of ids) if (!kept.has(id)) missing.set(rootOf(id), [...(missing.get(rootOf(id)) ?? []), id])
  await Promise.all(
    [...missing.values()].map(async (asked) => {
      for (const id of asked) {
        if (kept.has(id)) continue
        const thread = await call(threadSchema, 'cmod/Board', 'thread', [app(), id]).catch((error: unknown) => {
          if (error instanceof Error && error.message.includes('not found')) return undefined
          throw error
        })
        if (thread === undefined) continue
        const wanted = new Set(asked)
        for (const post of [thread.message, ...thread.replies]) if (wanted.has(post.id)) keep(post.id, { post, thread: thread.message })
      }
    }),
  )
  return Object.fromEntries(ids.flatMap((id) => (kept.has(id) ? [[id, kept.get(id)!]] : [])))
}

/** The posts a thread links, so its chips are drawn with their names at once. The page asks again for the ones that failed. */
export const linkedIn = (thread: BoardThread): Promise<Record<string, Post>> => postsOf([...new Set([thread.message, ...thread.replies].flatMap((each) => (each.references ?? []).flatMap(({ kind, id }) => (kind === 'thread' ? [id] : []))))]).catch(() => ({}))

/** Puts a changed message in the posts kept. */
export function changePost(message: BoardMessage): void {
  for (const kept of posts.all())
    for (const [id, { post, thread }] of kept) if (id === message.id || thread.id === message.id) kept.set(id, { post: id === message.id ? message : post, thread: thread.id === message.id ? message : thread })
}
