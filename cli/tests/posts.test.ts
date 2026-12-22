import { afterEach, describe, expect, test } from 'bun:test'
import { postIn, readPost } from '../src/app/lib/posts.js'
import type { BoardMessage } from '../src/shared/board.js'

const message = (id: string) => ({ id, text: id }) as BoardMessage

const realFetch = globalThis.fetch

afterEach(() => void (globalThis.fetch = realFetch))

describe('the posts a message links', () => {
  test('are read in one request, and one that is gone reads as none', async () => {
    const asked: string[][] = []
    globalThis.fetch = (async (url: string) => {
      const ids = new URL(url, 'http://localhost').searchParams.getAll('id')
      asked.push(ids)
      return Response.json(Object.fromEntries(ids.filter((id) => id !== 'gone').map((id) => [id, { post: message(id), thread: message('t') }])))
    }) as typeof fetch
    const found = await Promise.all(['a', 'b', 'a', 'gone'].map(readPost))
    expect(found.map((each) => each?.post.id)).toEqual(['a', 'b', 'a', undefined])
    expect(asked).toEqual([['a', 'b', 'gone']])
  })

  test('come from the thread this page holds', () => {
    const thread = { message: message('t'), replies: [message('t-1')] }
    expect(postIn(thread, 't-1')).toEqual({ post: message('t-1'), thread: message('t') })
    expect(postIn(thread, 't-2')).toBeUndefined()
    expect(postIn(undefined, 't')).toBeUndefined()
  })
})
