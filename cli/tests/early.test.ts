import { describe, expect, test } from 'bun:test'
import { endOf, type ActivityItem, type BoardMessage, type ReadMark, type Task } from '../src/shared/board.js'
import { answered, closedAs, done, inThreads, labeled, marksRead, marksSnoozed, marksUnread, reacted, saved, snoozed, unread } from '../src/shared/early.js'

const message = (id: string, more: Partial<BoardMessage> = {}) => ({ id, thread: id, channel: 'cmod', text: id, re: null, labels: {}, reactions: {}, createdAt: '2026-12-21T10:00:00Z', ...more }) as BoardMessage

const row = (thread: string, more: Partial<ActivityItem> = {}): ActivityItem => ({ thread, first: message(thread), post: message(thread), why: 'tag', label: null, since: null, isUnread: true, isAnswered: false, snoozed: null, saved: null, cleared: null, at: '2026-12-21T10:00:00Z', ...more })

const now = '2026-12-22T10:00:00Z'

const a = row('a')

const [rows, lone] = [[a, row('b')], [row('b')]]

const threadsIn = (list: readonly ActivityItem[]) => list.map((each) => each.thread)

describe('what a press sets in Activity', () => {
  const looks: readonly (readonly [string, readonly ActivityItem[], readonly string[]])[] = [
    ['Done leaves Unread', done('a', a, now)(rows, 'unread'), ['b']],
    ['Done joins Done', done('a', a, now)(lone, 'done'), ['a', 'b']],
    ['Done stays in All', done('a', a, now)(rows, 'all'), ['a', 'b']],
    ['a snooze leaves Unread', snoozed('a', a, now)(rows, 'unread'), ['b']],
    ['a snooze joins Snoozed', snoozed('a', a, now)(lone, 'snoozed'), ['a', 'b']],
    ['Undo of a snooze comes back', snoozed('a', a, null)(lone, 'unread'), ['a', 'b']],
    ['a save joins Saved', saved('a', a, now)(lone, 'saved'), ['a', 'b']],
    ['an unsave leaves Saved', saved('a', a, null)(rows, 'saved'), ['b']],
    ['unread brings a Done row back', unread('a', { ...a, cleared: now })(lone, 'unread'), ['a', 'b']],
  ]
  for (const [name, after, threads] of looks) test(name, () => expect(threadsIn(after)).toEqual([...threads]))

  test('an answer reads the row, which stays, and not a post that came after it', () => {
    expect(answered('a', now)([row('a', { why: 'question', since: now }), row('b')], 'unread')[0]).toMatchObject({ isUnread: true, isAnswered: true, why: 'tag', since: null })
    expect(answered('a', '2026-12-20T10:00:00Z')(rows, 'unread')).toBe(rows)
  })

  test('marking it unread takes the answer back', () => {
    expect(unread('a', row('a'))([row('a', { isAnswered: true })], 'unread')[0]).toMatchObject({ isUnread: true, isAnswered: false })
  })

  test('a list that shows it already stays the same object', () => {
    expect(done('c', undefined, now)(rows, 'unread')).toBe(rows)
    const cleared = [row('a', { cleared: '2026-12-22T09:00:00Z' })]
    expect(done('a', a, now)(cleared, 'all')).toBe(cleared)
  })
})

describe('what a press sets in the read marks', () => {
  const marks: readonly ReadMark[] = [{ thread: 'a', channel: 'cmod', unread: 2, unreadFrom: 'a-1', snoozed: null }]

  test('reading, marking unread, and snoozing', () => {
    expect(marksRead('a')(marks)).toEqual([])
    expect(marksRead('b')(marks)).toBe(marks)
    expect(marksUnread('b', 'dent', 'b-1', 3)(marks)).toHaveLength(2)
    expect(marksSnoozed('a', 'cmod', now)(marks)[0]?.snoozed).toBe(now)
    expect(marksSnoozed('a', 'cmod', null)(marksSnoozed('a', 'cmod', now)(marks))).toEqual([...marks])
  })
})

describe('closing a thread', () => {
  const task = (more: Partial<Task> = {}) => message('a', { labels: { stage: 'build' }, task: { state: 'claimed', for: 'person+ag_b', blockedBy: [], ...more } as unknown as Task })

  test('a post closes and opens again, and never becomes a task', () => {
    const closed = closedAs('completed')(message('a'))
    expect(endOf(closed)).toBe('completed')
    expect(endOf(closedAs('canceled')(message('a')))).toBe('canceled')
    expect(endOf(closedAs(null)(closed))).toBeUndefined()
    expect(closed.task).toBeUndefined()
  })

  test('a task closes, and opens again as ready with its stage and its agent', () => {
    const closed = closedAs('canceled')(task())
    expect(endOf(closed)).toBe('canceled')
    expect(closedAs(null)(closed)).toMatchObject({ labels: { stage: 'build' }, task: { state: 'ready', for: 'person+ag_b' } })
  })

  test('a task that waits for something waits again once it opens', () => {
    const waits = task({ state: 'waiting', blockedBy: [{ kind: 'person' }] as unknown as Task['blockedBy'] })
    expect(closedAs(null)(closedAs('completed')(waits)).task?.state).toBe('waiting')
  })
})

describe('what a press sets on a post', () => {
  test('a reaction is on or off, once', () => {
    const on = reacted('thumbs_up', true)(message('t', { reactions: { thumbs_up: ['agent'] } }))
    expect(on.reactions).toEqual({ thumbs_up: ['agent', 'person'] })
    expect(reacted('thumbs_up', true)(on)).toBe(on)
    expect(reacted('thumbs_up', false)(reacted('thumbs_up', true)(message('t'))).reactions).toEqual({})
  })

  test('labels change in the list, and a list without the post stays the same object', () => {
    const list = { threads: [{ message: message('t', { labels: { stage: 'build', due: 'x' } }), replies: 0, last: null, statuses: [] }], older: null }
    expect(inThreads('t', labeled({ stage: 'verify' }, ['due']))(list).threads[0]?.message.labels).toEqual({ stage: 'verify' })
    expect(inThreads('u', labeled({ stage: 'verify' }, []))(list)).toBe(list)
  })
})
