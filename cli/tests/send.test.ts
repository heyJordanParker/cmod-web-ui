import { describe, expect, test } from 'bun:test'
import type { BoardMessage, BoardThread, BoardThreads } from '../src/shared/board.js'
import { repliedIn, repliedInList, startedIn, type Posting } from '../src/shared/early.js'

const message = (id: string, version: number, more: Partial<BoardMessage> = {}): BoardMessage => ({ id, channel: 'cmod', text: id, re: 'th_a', replyTo: null, thread: 'th_a', labels: {}, reactions: {}, createdAt: '2026-12-21T10:00:00Z', editedAt: null, deleted: false, attachments: [], author: { kind: 'person', handle: 'jordan', name: 'jordan' }, by: { actor: 'person' }, version, ...more })

const thread: BoardThread = { message: message('th_a', 1, { re: null }), replies: [message('th_a-1', 2)], unread: [], statuses: [] }

const list: BoardThreads = { threads: [{ message: thread.message, replies: 1, last: message('th_a-1', 2), statuses: [] }], older: null }

const reply = (): Posting => ({ message: message('pending-1', 0), saved: undefined })

const start = (): Posting => ({ message: message('pending-1', 0, { re: null, thread: 'pending-1' }), saved: undefined })

describe('a reply on its way', () => {
  test('stands in its thread, and counts in the list', () => {
    expect(repliedIn(reply())(thread).replies.map((each) => each.id)).toEqual(['th_a-1', 'pending-1'])
    expect(repliedInList(reply())(list).threads[0]).toMatchObject({ replies: 2, last: { id: 'pending-1' } })
  })

  test('stands once when the Board shows it first', () => {
    const posting: Posting = { ...reply(), saved: { id: 'th_a-2', version: 3 } }
    const held = { ...thread, replies: [...thread.replies, message('th_a-2', 3)] }
    expect(repliedIn(posting)(held)).toBe(held)
    expect(repliedIn(posting)(thread).replies.map((each) => each.id)).toEqual(['th_a-1', 'th_a-2'])
  })

  test('is counted once when an agent answers it before the write does', () => {
    const answered: BoardThreads = { ...list, threads: [{ ...list.threads[0]!, replies: 3, last: message('th_a-3', 4) }] }
    expect(repliedInList({ ...reply(), saved: { id: 'th_a-2', version: 3 } })(answered)).toBe(answered)
  })
})

describe('a thread on its way', () => {
  test('stands in its channel and in every channel, and in no other', () => {
    expect(startedIn(start(), ['cmod'], [])(list).threads).toHaveLength(2)
    expect(startedIn(start(), [], [])(list).threads).toHaveLength(2)
    expect(startedIn(start(), ['dent'], [])(list)).toBe(list)
    expect(startedIn(start(), ['cmod'], ['stage=build'])(list)).toBe(list)
  })

  test('is one row, with the reply the server counts, once the Board shows it', () => {
    const shown: BoardThreads = { ...list, threads: [...list.threads, { message: message('th_b', 5, { re: null }), replies: 1, last: message('th_b-1', 6), statuses: [] }] }
    expect(startedIn({ ...start(), saved: { id: 'th_b', version: 5 } }, ['cmod'], [])(shown)).toBe(shown)
  })
})
