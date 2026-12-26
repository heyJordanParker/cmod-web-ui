import { describe, expect, test } from 'bun:test'
import { asksPerson, isUnanswered, rowAfter, unansweredAfter, unreadCount, unreadIn, unreadRows, withOpen, type Why } from '../src/shared/activity.js'
import { nextRow } from '../src/shared/row-step.js'

const row = (thread: string, why: Why, at: string, more: { since?: string; isUnread?: boolean; isAnswered?: boolean; channel?: string } = {}) => ({ thread, why, at, since: more.since ?? null, isUnread: more.isUnread ?? true, isAnswered: more.isAnswered ?? false, first: { channel: more.channel ?? 'dent' } })

const rows = [row('follow', 'follow', '9'), row('direct', 'direct', '1'), row('tag', 'tag', '5'), row('newer tag', 'tag', '6', { channel: 'cmod' }), row('new question', 'question', '8', { since: '8' }), row('old question', 'question', '7', { since: '2' }), row('cleared tag', 'tag', '9', { isUnread: false }), row('answered', 'tag', '7', { isAnswered: true }), row('answered later', 'follow', '8', { isAnswered: true })]

describe('the Unread list', () => {
  const ids = unreadRows(rows).map((each) => each.thread)

  test('holds the longest wait first, then tags, then followed threads, and under them what was answered and not cleared', () => {
    expect(ids).toEqual(['old question', 'new question', 'newer tag', 'tag', 'direct', 'follow', 'answered later', 'answered'])
  })

  test('is as long as the red number says, and each channel counts its own rows', () => {
    expect(unreadCount(rows)).toBe(8)
    expect([...unreadIn(rows)]).toEqual([['dent', 7], ['cmod', 1]])
  })

  test('keeps the open row in its place when its answer sorts it lower, until another opens', () => {
    const after = unreadRows(rows.map((each) => (each.thread === 'newer tag' ? { ...each, isAnswered: true } : each)))
    expect(withOpen(after, ids, 'newer tag').map((each) => each.thread)).toEqual(ids)
    expect(withOpen(after, ids, 'tag')).toEqual(after)
  })

  test('drops the open row once it is cleared', () => {
    const before = unreadRows(rows)
    const after = before.filter((each) => each.thread !== 'newer tag')
    expect(withOpen(after, before.map((each) => each.thread), 'newer tag')).toEqual(after)
  })

  test('a question waits until a reply, and a reaction answers any other row', () => {
    expect([row('a', 'question', '1', { isAnswered: true }), row('a', 'tag', '1', { isAnswered: true }), row('a', 'tag', '1')].map(isUnanswered)).toEqual([true, false, true])
  })

  test('after an answer opens the next row that is not answered, then the first one, then none', () => {
    const list = unreadRows(rows)
    expect(unansweredAfter(list, 'tag')?.thread).toBe('direct')
    expect(unansweredAfter(list, 'follow')?.thread).toBe('old question')
    expect(unansweredAfter([row('a', 'tag', '1'), row('b', 'tag', '1', { isAnswered: true })], 'a')).toBeUndefined()
  })

  test('opens the row below next, then the first one left, then none', () => {
    const list = [{ thread: 'a' }, { thread: 'b' }]
    expect(rowAfter(list, 'a')?.thread).toBe('b')
    expect(rowAfter(list, 'b')?.thread).toBe('a')
    expect(rowAfter([{ thread: 'a' }], 'a')).toBeUndefined()
  })

  test('up and down stop at the ends', () => {
    expect([nextRow(ids, undefined, 1), nextRow(ids, ids[0], 1), nextRow(ids, ids[0], -1), nextRow(ids, 'answered', 1)]).toEqual([ids[0], ids[1], ids[0], 'answered'])
  })
})

test('a post asks the person when it tags them and says it is a question, and a tag alone asks nothing', () => {
  const post = { by: { actor: 'person+ag_dent' }, references: [{ kind: 'person', id: 'person', start: 0, end: 9 }], labels: { question: '' } } as unknown as Parameters<typeof asksPerson>[0]
  expect([asksPerson(post), asksPerson({ ...post, labels: {} }), asksPerson({ ...post, references: [] })]).toEqual([true, false, false])
})
