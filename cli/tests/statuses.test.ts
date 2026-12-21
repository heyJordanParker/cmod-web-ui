import { describe, expect, test } from 'bun:test'
import { shownAvatars, thinkingLine } from '../src/shared/statuses.js'

describe("a thread's thinking line, worded as Slack words several typers", () => {
  test('names one agent, two agents, then several', () => {
    expect(thinkingLine([])).toBeNull()
    expect(thinkingLine(['jarvis'])).toBe('jarvis is thinking…')
    expect(thinkingLine(['jarvis', 'project-manager'])).toBe('jarvis and project-manager are thinking…')
    expect(thinkingLine(['jarvis', 'project-manager', 'cmod'])).toBe('Several agents are thinking…')
  })

  test('stacks up to 3 avatars, then counts the rest', () => {
    expect(shownAvatars(['a'])).toEqual({ shown: ['a'], more: 0 })
    expect(shownAvatars(['a', 'b', 'c'])).toEqual({ shown: ['a', 'b', 'c'], more: 0 })
    expect(shownAvatars(['a', 'b', 'c', 'd', 'e'])).toEqual({ shown: ['a', 'b', 'c'], more: 2 })
  })
})
