import { describe, expect, test } from 'bun:test'
import { ownerOf } from '../src/shared/board.js'

const task = (given: string | null) => ({ state: 'ready', for: given })

describe("a thread's Owner is its task's assignee", () => {
  test('names the assigned agent, session, or person', () => {
    expect(ownerOf({ by: { actor: 'person+ag_starter' }, task: task('person+ag_bf5ng32m3ghm') })).toBe('ag_bf5ng32m3ghm')
    expect(ownerOf({ by: { actor: 'person+ag_starter' }, task: task('person+6a9f9ff3-75a6-48d0-b44c-e41e57558dfa') })).toBe('6a9f9ff3-75a6-48d0-b44c-e41e57558dfa')
    expect(ownerOf({ by: { actor: 'person+ag_starter' }, task: task('person') })).toBe('person')
  })

  test('falls back to who started the thread, and a post that is no task has none', () => {
    expect(ownerOf({ by: { actor: 'person+ag_starter' }, task: task(null) })).toBe('ag_starter')
    expect(ownerOf({ by: { actor: 'person' }, task: task(null) })).toBe('person')
    expect(ownerOf({ by: { actor: 'person+ag_starter' } })).toBeUndefined()
  })
})
