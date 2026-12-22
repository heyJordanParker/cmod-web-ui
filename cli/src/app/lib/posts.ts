import type { BoardMessage } from '../../shared/board.js'
import type { Post } from '../../server/posts.js'
import { api, read } from './api.js'

type Asked = { readonly found: (post: Post | null) => void; readonly failed: (error: unknown) => void }

const most = 100

let asked = new Map<string, Asked[]>()

async function ask(): Promise<void> {
  const batch = asked
  asked = new Map()
  const ids = [...batch.keys()]
  for (let at = 0; at < ids.length; at += most) {
    const part = ids.slice(at, at + most)
    try {
      const posts: Readonly<Record<string, Post>> = await read(api.board.posts.$get({ query: { id: part } }))
      for (const id of part) for (const { found } of batch.get(id) ?? []) found(posts[id] ?? null)
    } catch (error) {
      for (const id of part) for (const { failed } of batch.get(id) ?? []) failed(error)
    }
  }
}

/** Reads a post by its id, in one request with every other post asked for in the same moment. */
export const readPost = (id: string): Promise<Post | null> =>
  new Promise((found, failed) => {
    if (asked.size === 0) setTimeout(() => void ask(), 20)
    asked.set(id, [...(asked.get(id) ?? []), { found, failed }])
  })

export const postIn = (thread: { readonly message: BoardMessage; readonly replies: readonly BoardMessage[] } | undefined, id: string): Post | undefined => {
  const post = thread === undefined ? undefined : [thread.message, ...thread.replies].find((each) => each.id === id)
  return thread === undefined || post === undefined ? undefined : { post, thread: thread.message }
}
