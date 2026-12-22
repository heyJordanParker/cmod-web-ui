import { describe, expect, test } from 'bun:test'
import { activityCounts, activityFilters, activityRows, forYouIn, isForYou, listOf, nextRow, reasonOf } from '../src/shared/activity.js'
import type { Task } from '../src/shared/board.js'

const item = (thread: string, reasons: string[], unread: number, at: string, mentions = 0, task?: Task, channel = 'dent') => ({ thread, reasons, unread, at, mentions, first: { channel, ...(task === undefined ? {} : { task }) } })

const asked: Task = { state: 'waiting', blockedBy: [{ kind: 'person', by: 'person+ag_a', since: '2026-12-20T00:00:00Z' }] }

const askedBefore: Task = { state: 'blocked', blocked: { reason: 'Your question is in #th_q-1', kind: 'jordan' }, blockedBy: [] }

const items = [item('th_r', ['reaction'], 1, '2026-12-20T00:30:00Z'), item('th_a', ['thread'], 2, '2026-12-20T01:00:00Z'), item('th_b', ['mention', 'channel'], 1, '2026-12-20T03:00:00Z', 1), item('th_c', ['task'], 0, '2026-12-20T02:00:00Z'), item('th_d', ['channel'], 0, '2026-12-20T04:00:00Z')]

const threads = (filter: (typeof activityFilters)[number]) => activityRows(items, filter).map((each) => each.thread)

describe('the Board Activity view, as Slack\'s', () => {
  test('All lists every item, newest first', () => {
    expect(threads('all')).toEqual(['th_d', 'th_b', 'th_c', 'th_a', 'th_r'])
  })

  test('Unreads lists only what is unread', () => {
    expect(threads('unreads')).toEqual(['th_b', 'th_a', 'th_r'])
  })

  test('Mentions, Threads and Tasks for you each list their reason', () => {
    expect(threads('mentions')).toEqual(['th_b'])
    expect(threads('threads')).toEqual(['th_a'])
    expect(threads('tasks')).toEqual(['th_c'])
    expect(threads('reactions')).toEqual(['th_r'])
  })

  test('Saved and Cleared read their own lists, and every other filter reads the inbox', () => {
    expect(activityFilters.map(listOf)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, 'saved', 'cleared'])
  })

  test('the red count is what is for you, and the grey count every unread thread', () => {
    expect(activityCounts(items)).toEqual({ forYou: 1, unread: 3 })
  })

  test('a thread that mentioned you once stays plain on its next reply', () => {
    const next = item('th_e', ['mention', 'thread'], 1, '', 0)
    expect(isForYou(next)).toBe(false)
    expect(reasonOf(next)).toBe('thread')
  })

  test('an unread answer to you is for you', () => {
    const answered = item('th_e', ['answer', 'thread'], 1, '', 1)
    expect(isForYou(answered)).toBe(true)
    expect(reasonOf(answered)).toBe('answer')
  })

  test('a question for you stays for you after you read it, however the task was blocked', () => {
    for (const task of [asked, askedBefore]) {
      expect(isForYou(item('th_e', ['review'], 0, '', 0, task))).toBe(true)
      expect(reasonOf(item('th_e', ['review'], 0, '', 0, task))).toBe('review')
    }
  })

  test('each channel counts its own threads, and the counts add up to the red count', () => {
    const all = [...items, item('th_e', ['review'], 0, '', 0, asked, 'cmod'), item('th_f', ['mention'], 2, '', 2, undefined, 'cmod'), item('th_g', ['thread'], 2, '', 0, undefined, 'rulebook')]
    expect([...forYouIn(all)]).toEqual([['dent', 1], ['cmod', 2]])
    expect(activityCounts(all).forYou).toBe(3)
  })

  test('up and down move through the rows and stop at the ends', () => {
    const rows = ['th_d', 'th_b', 'th_c']
    expect(nextRow(rows, undefined, 1)).toBe('th_d')
    expect(nextRow(rows, 'th_d', 1)).toBe('th_b')
    expect(nextRow(rows, 'th_d', -1)).toBe('th_d')
    expect(nextRow(rows, 'th_c', 1)).toBe('th_c')
  })
})
