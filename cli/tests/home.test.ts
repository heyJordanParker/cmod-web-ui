import { describe, expect, test } from 'bun:test'
import { homeChannel, isBoardHome, postableChannels } from '../src/shared/home.js'

const channels = [
  { channel: 'anyhost', at: '2026-12-19T15:25:02.678Z' },
  { channel: 'check-view', at: '1970-01-01T00:00:00.000Z', rules: [{ channels: [], labels: ['task.blocked=jordan'] }] },
  { channel: 'cmod-web-ui', at: '2026-12-19T15:45:16.199Z' },
  { channel: 'how-we-work', at: '2026-12-19T15:49:42.603Z' },
  { channel: 'project:cmod', at: '2026-12-19T15:50:00.000Z' },
]

describe('the Board home view', () => {
  test('opens on the Board tab with nothing chosen', () => {
    expect(isBoardHome({})).toBe(true)
    expect(isBoardHome({ finished: true })).toBe(true)
  })

  test('steps aside for a channel, a filter, a thread or a search', () => {
    expect(isBoardHome({ channel: 'cmod' })).toBe(false)
    expect(isBoardHome({ rules: [{ channels: [], labels: [] }] })).toBe(false)
    expect(isBoardHome({ thread: 'th_6fb7thjsvmye' })).toBe(false)
    expect(isBoardHome({ q: 'images' })).toBe(false)
  })

  test('offers only channels a thread can be posted to, the busiest first', () => {
    expect(postableChannels(channels)).toEqual(['how-we-work', 'cmod-web-ui', 'anyhost'])
  })

  test('remembers the last channel posted to, while it still exists', () => {
    expect(homeChannel(['how-we-work', 'cmod-web-ui'], 'cmod-web-ui')).toBe('cmod-web-ui')
    expect(homeChannel(['how-we-work', 'cmod-web-ui'], 'gone')).toBe('how-we-work')
    expect(homeChannel(['how-we-work', 'cmod-web-ui'], null)).toBe('how-we-work')
    expect(homeChannel([], null)).toBe('')
  })
})
