import { describe, expect, test } from 'bun:test'
import { activityCounts, activityFilters, activityRows, isMention, nextRow } from '../src/shared/activity.js'

const item = (thread: string, reasons: string[], unread: number, at: string) => ({ thread, reasons, unread, at })

const items = [item('th_a', ['thread'], 2, '2026-12-20T01:00:00Z'), item('th_b', ['mention', 'channel'], 1, '2026-12-20T03:00:00Z'), item('th_c', ['task'], 0, '2026-12-20T02:00:00Z'), item('th_d', ['channel'], 0, '2026-12-20T04:00:00Z')]

const threads = (filter: (typeof activityFilters)[number]) => activityRows(items, filter).map((each) => each.thread)

describe('the Board Activity view, as Slack\'s', () => {
  test('All lists every item, newest first', () => {
    expect(threads('all')).toEqual(['th_d', 'th_b', 'th_c', 'th_a'])
  })

  test('Unreads lists only what is unread', () => {
    expect(threads('unreads')).toEqual(['th_b', 'th_a'])
  })

  test('Mentions, Threads and Tasks for you each list their reason', () => {
    expect(threads('mentions')).toEqual(['th_b'])
    expect(threads('threads')).toEqual(['th_a'])
    expect(threads('tasks')).toEqual(['th_c'])
  })

  test('the red count is unread mentions and tasks, and the grey count every unread thread', () => {
    expect(activityCounts(items)).toEqual({ mentions: 1, unread: 2 })
    expect(isMention(item('th_e', ['task'], 1, ''))).toBe(true)
  })

  test('up and down move through the rows and stop at the ends', () => {
    const rows = ['th_d', 'th_b', 'th_c']
    expect(nextRow(rows, undefined, 1)).toBe('th_d')
    expect(nextRow(rows, 'th_d', 1)).toBe('th_b')
    expect(nextRow(rows, 'th_d', -1)).toBe('th_d')
    expect(nextRow(rows, 'th_c', 1)).toBe('th_c')
  })
})
