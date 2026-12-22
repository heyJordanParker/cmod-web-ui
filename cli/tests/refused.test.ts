import { describe, expect, test } from 'bun:test'
import { giveBack, stillRefused } from '../src/shared/refused.js'

const sent = { mail: 7, text: '/Users/me/notes.md is stale' }

describe('a prompt a session refused', () => {
  test('comes back to an empty box with its reason', () => {
    expect(giveBack('', sent, 'no command /Users')).toEqual({ box: '/Users/me/notes.md is stale', refused: { mail: 7, reason: 'no command /Users' } })
  })

  test('leaves a new draft in the box, and stays with its reason', () => {
    expect(giveBack('something new', sent, 'no command /Users')).toEqual({ box: 'something new', refused: { mail: 7, reason: 'no command /Users', text: '/Users/me/notes.md is stale' } })
  })

  test('shows no longer once it is sent again, and another refused text still does', () => {
    const refused = [{ mail: 7, reason: 'a' }, { mail: 8, reason: 'b', text: 'one' }, { mail: 9, reason: 'c', text: 'two' }]
    expect(stillRefused(refused, 'one')).toEqual([{ mail: 9, reason: 'c', text: 'two' }])
  })
})
