import { describe, expect, test } from 'bun:test'
import { blockersText, isBlocked, isWaitingOnYou, type Blocker } from '../src/shared/blockers.js'

const by = 'person+ag_owner'

const since = '2026-12-22T10:00:00Z'

const you: Blocker = { kind: 'person', by, since }

describe('what a task waits on', () => {
  test('a task nothing blocks waits on no one', () => {
    expect(isBlocked({ blocked: null, blockedBy: [] })).toBe(false)
    expect(isWaitingOnYou({ blocked: null, blockedBy: [] })).toBe(false)
  })

  test('a task blocked by an agent is blocked and does not wait on you', () => {
    const task = { blockedBy: [{ kind: 'agent', agent: 'ag_dent', by, since } as const] }
    expect(isBlocked(task)).toBe(true)
    expect(isWaitingOnYou(task)).toBe(false)
  })

  test('a task blocked by you and a thread waits on you', () => {
    expect(isWaitingOnYou({ blockedBy: [{ kind: 'thread', thread: 'th_a', by, since }, you] })).toBe(true)
  })

  test('a closed task waits on no one, and waits again once it opens', () => {
    expect(isWaitingOnYou({ state: 'completed', blockedBy: [you] })).toBe(false)
    expect(isBlocked({ state: 'canceled', blockedBy: [you] })).toBe(false)
    expect(isWaitingOnYou({ state: 'waiting', blockedBy: [you] })).toBe(true)
  })

  test('each blocker reads as the thing it waits on', () => {
    expect(blockersText({ blockedBy: [{ kind: 'agent', agent: 'person+ag_dent', by, since }, { kind: 'thread', thread: 'th_a', by, since }, { kind: 'reply', reply: 'th_a-1', by, since }, { kind: 'check', command: 'npm view x', by, since }] })).toBe('@[person+ag_dent]\n\n#th_a\n\n#th_a-1\n\n`npm view x`')
  })
})
