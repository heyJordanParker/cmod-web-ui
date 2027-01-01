import { describe, expect, test } from 'bun:test'
import { actorsOf, agentOfActor, reactedLine, youFirst } from '../src/shared/reactions.js'

describe('who reacted', () => {
  test('names you first, each actor once', () => {
    expect(youFirst(actorsOf(['person+ag_a', 'person', 'person+ag_a', 7]))).toEqual(['person', 'person+ag_a'])
  })

  test('finds the agent behind an actor', () => {
    expect(agentOfActor('person+ag_d6fjrulo3r46')).toBe('ag_d6fjrulo3r46')
  })

  test('reads as Slack writes it', () => {
    expect(reactedLine(['You'], 'thumbs_up')).toBe('You reacted with :thumbs_up:')
    expect(reactedLine(['You', 'Neon'], 'check')).toBe('You and Neon reacted with :check:')
    expect(reactedLine(['You', 'Neon', 'Antigravity'], 'heart')).toBe('You, Neon, and Antigravity reacted with :heart:')
    expect(reactedLine(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 'party')).toBe('A, B, C, D, and 3 others reacted with :party:')
  })
})
