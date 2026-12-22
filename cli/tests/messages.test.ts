import { describe, expect, test } from 'bun:test'
import { messagesHolding } from '../src/server/messages.js'
import type { Message } from '../src/shared/schemas.js'

const all: Message[] = Array.from({ length: 1000 }, (_, index) => ({ id: `m${index}`, at: '2026-12-22T00:00:00Z', type: 'reply' }))

const read = async (last: number) => all.slice(-last)

describe("a link to a session's message reads back far enough to hold it", () => {
  test('a recent message needs no more than the newest page', async () => {
    const page = await messagesHolding('m950', 100, read)
    expect([page[0]?.id, page.at(-1)?.id]).toEqual(['m900', 'm999'])
  })

  test('an older message comes with a few before it and everything after it', async () => {
    const page = await messagesHolding('m300', 100, read)
    expect([page[0]?.id, page.at(-1)?.id]).toEqual(['m250', 'm999'])
  })

  test('the first message of the session, and one that is gone', async () => {
    expect((await messagesHolding('m0', 100, read))[0]?.id).toBe('m0')
    expect((await messagesHolding('gone', 100, read)).length).toBe(100)
  })
})
