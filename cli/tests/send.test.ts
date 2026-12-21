import { describe, expect, test } from 'bun:test'
import type { BoardMessage } from '../src/shared/board.js'
import { swappedReply, withoutReply, withReply } from '../src/app/lib/send.js'

const message = (id: string, createdAt: string, text = id): BoardMessage => ({ id, channel: 'cmod-web-ui', text, re: 'th_a', replyTo: null, thread: 'th_a', labels: {}, reactions: {}, createdAt, editedAt: null, deleted: false, attachments: [], author: { kind: 'person', handle: 'jordan', name: 'jordan' }, by: { actor: 'person' } })
const thread = { message: message('th_a', '2026-12-21T10:00:00Z'), replies: [message('th_a-1', '2026-12-21T10:01:00Z')] }
const pending = message('pending-1', '2026-12-21T10:02:00Z', 'on my way')
const saved = message('th_a-2', '2026-12-21T10:02:01Z', 'on my way')

describe('an optimistic reply', () => {
  test('shows at once', () => {
    expect(withReply(thread, pending)?.replies.map((each) => each.id)).toEqual(['th_a-1', 'pending-1'])
  })

  test('a failed send removes it', () => {
    expect(withoutReply(withReply(thread, pending), 'pending-1')).toEqual(thread)
  })

  test('the saved reply replaces it once', () => {
    expect(swappedReply(withReply(thread, pending), 'pending-1', saved)?.replies.map((each) => each.id)).toEqual(['th_a-1', 'th_a-2'])
  })

  test('stays one message when the Board copy arrived first', () => {
    const both = withReply(withReply(thread, pending), saved)
    expect(swappedReply(both, 'pending-1', saved)?.replies.map((each) => each.id)).toEqual(['th_a-1', 'th_a-2'])
  })
})
