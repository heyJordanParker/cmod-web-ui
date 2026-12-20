import { describe, expect, test } from 'bun:test'
import { activityCounts, activityRows, isMention } from '../src/shared/activity.js'

const item = (thread: string, reasons: string[], unread: number, at: string) => ({ thread, reasons, unread, at })

const items = [item('th_a', ['thread'], 2, '2026-12-20T01:00:00Z'), item('th_b', ['mention', 'channel'], 1, '2026-12-20T03:00:00Z'), item('th_c', ['task'], 0, '2026-12-20T02:00:00Z'), item('th_d', ['channel'], 0, '2026-12-20T04:00:00Z')]

describe('the Board Activity view', () => {
  test('Mentions lists what @mentions Jordan or hands him a task, newest first', () => {
    expect(activityRows(items, 'mentions').map((each) => each.thread)).toEqual(['th_b', 'th_c'])
  })

  test('All lists every item, newest first', () => {
    expect(activityRows(items, 'all').map((each) => each.thread)).toEqual(['th_d', 'th_b', 'th_c', 'th_a'])
  })

  test('the red count is unread mentions, and the grey count every unread thread', () => {
    expect(activityCounts(items)).toEqual({ mentions: 1, unread: 2 })
  })

  test('a task for Jordan counts as a mention', () => {
    expect(isMention(item('th_e', ['task'], 1, ''))).toBe(true)
    expect(isMention(item('th_f', ['thread', 'channel'], 1, ''))).toBe(false)
  })
})
