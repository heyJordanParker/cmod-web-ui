import { describe, expect, test } from 'bun:test'
import { thinkingIn, type ThreadStatus } from '../src/shared/statuses.js'

const thinking = (actor: string, since: string): ThreadStatus => ({ actor: `person+${actor}`, status: 'thinking', since })

describe('the agents a thread shows as thinking', () => {
  test('a thread no agent works on shows none', () => {
    expect(thinkingIn([])).toEqual([])
  })

  test('two agents show in the order they started', () => {
    expect(thinkingIn([thinking('ag_pm', '2026-12-22T06:00:05Z'), thinking('ag_jarvis', '2026-12-22T06:00:01Z')])).toEqual(['ag_jarvis', 'ag_pm'])
  })

  test('an agent two of its sessions work for shows once', () => {
    expect(thinkingIn([thinking('ag_jarvis', '2026-12-22T06:00:01Z'), thinking('ag_jarvis', '2026-12-22T06:00:03Z')])).toEqual(['ag_jarvis'])
  })
})
