import { expect, test } from 'bun:test'
import { withSessions, type SessionPlace } from '../src/server/workers.js'

const session = (id: string, lastAt: string, more: Partial<SessionPlace> = {}) => ({ id, project: '/dev/dent', cwd: '/dev/dent', repository: 'github.com/owner/dent', agentType: 'jarvis', lastAt, ...more, device: undefined })

test('an ended session keeps its agent and folder, and a running one is this computer\'s unless it says another', () => {
  const record = new Map<string, SessionPlace>()
  expect(withSessions(record, [session('ended', '1'), { ...session('far', '1'), device: { id: 'studio' } }], 'mac')).toBe(true)
  expect(withSessions(record, [session('running', '2')], 'mac')).toBe(true)
  expect([...record.values()].map(({ id, device }) => [id, device])).toEqual([['ended', 'mac'], ['far', 'studio'], ['running', 'mac']])
})

test('only a new session or a changed agent counts as a change, and an older record never replaces a newer one', () => {
  const record = new Map<string, SessionPlace>()
  withSessions(record, [session('a', '5')], 'mac')
  expect(withSessions(record, [session('a', '6')], 'mac')).toBe(false)
  expect(withSessions(record, [session('a', '3', { agentType: 'builder' })], 'mac')).toBe(false)
  expect(record.get('a')?.agentType).toBe('jarvis')
  expect(withSessions(record, [session('a', '7', { agentType: 'builder' })], 'mac')).toBe(true)
})
