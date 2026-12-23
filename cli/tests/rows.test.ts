import { expect, test } from 'bun:test'
import { rowsOf } from '../src/shared/rows.js'
import type { Session } from '../src/shared/schemas.js'

const session = (id: string, fields: Partial<Session>): Session => ({
  id,
  title: id,
  project: `/Users/jordan/Developer/${id}`,
  cwd: `/Users/jordan/Developer/${id}`,
  model: 'claude-opus-5-5',
  startedAt: '2026-12-16T10:00:00.000Z',
  lastAt: '2026-12-16T12:00:00.000Z',
  harness: 'claude-code',
  isHeadless: false,
  isRunning: true,
  ...fields,
})

test('sessions group as Needs you, Replied, Working, Idle, as cmod web groups them', () => {
  const rows = rowsOf([
    session('idle', { process: { pid: 1, status: 'ready' }, lastTurn: { reason: 'answered', at: '2026-12-16T11:00:00.000Z', reply: 'Done.' }, visitedAt: '2026-12-16T11:30:00.000Z' }),
    session('working', { process: { pid: 2, status: 'running' }, openCall: { tool: 'Bash', summary: 'bun test' } }),
    session('replied', { process: { pid: 3, status: 'ready' }, lastTurn: { reason: 'answered', at: '2026-12-16T11:00:00.000Z', reply: 'Shipped 0.2.0.\nDetails follow.' } }),
    session('asks', { process: { pid: 4, status: 'waiting' }, waitingFor: { dialog: 'input needed', question: 'Which port?' } }),
    session('failed', { process: { pid: 5, status: 'ready' }, lastTurn: { reason: 'failed', at: '2026-12-16T11:00:00.000Z', failure: 'API error' } }),
  ])
  expect(rows.map(({ session: { id }, group, reason, isUnread }) => ({ id, group, reason, isUnread }))).toEqual([
    { id: 'asks', group: 'needs', reason: 'Asks: Which port?', isUnread: false },
    { id: 'failed', group: 'needs', reason: 'Failed: API error', isUnread: true },
    { id: 'replied', group: 'replied', reason: 'Shipped 0.2.0.\nDetails follow.', isUnread: true },
    { id: 'working', group: 'working', reason: 'Bash: bun test', isUnread: false },
    { id: 'idle', group: 'idle', reason: 'Done.', isUnread: false },
  ])
})

test('a session shows the repository it works in, and its folder when it is in none', () => {
  const nameOf = (fields: Partial<Session>) => rowsOf([session('one', fields)])[0]?.project
  expect(nameOf({ project: '/Users/jordan/dotfiles', cwd: '/Users/jordan/Developer/rulebook', repository: 'github.com/owner/rulebook' })).toBe('rulebook')
  expect(nameOf({ project: '/dev/dent/worktrees/design', cwd: '/dev/dent/worktrees/design', repository: 'github.com/owner/dent' })).toBe('dent')
  expect(nameOf({ project: '/tmp/first', cwd: '/tmp/second' })).toBe('second')
})
