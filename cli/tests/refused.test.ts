import { describe, expect, test } from 'bun:test'
import { later } from '../src/shared/drafts.js'
import { dismissed, isUnstarted, reasonsOf, sentFrom, withRefused, withUnsent } from '../src/shared/refused.js'

const stale = { mail: 7, text: '/Users/me/notes.md is stale', reason: 'no command /Users' }
const other = { mail: 9, text: '/nope', reason: 'no command /nope' }
const empty = { text: '', at: 1 }

describe('a prompt a session refused', () => {
  test('is back in an empty box with its reason, on a page that never sent it', () => {
    const box = withRefused(empty, [stale], 5)
    expect(box).toEqual({ text: '/Users/me/notes.md is stale', at: 5, back: 7 })
    expect(reasonsOf(box, [stale])).toEqual([{ mail: 7, reason: 'no command /Users' }])
  })

  test('comes back once: a text he changed since stays as he changed it', () => {
    const changed = { text: 'notes.md is stale', at: 6, back: 7 }
    expect(withRefused(changed, [stale], 9)).toEqual(changed)
    expect(withRefused({ ...changed, text: '' }, [stale], 9)).toEqual({ ...changed, text: '' })
  })

  test('leaves a new draft in the box, and stays with its reason', () => {
    const box = withRefused({ text: 'something new', at: 2 }, [stale], 5)
    expect(box).toEqual({ text: 'something new', at: 2 })
    expect(reasonsOf(box, [stale])).toEqual([{ mail: 7, reason: 'no command /Users', text: '/Users/me/notes.md is stale' }])
  })

  test('shows no longer once it is sent again, and another refused text still does', () => {
    const box = sentFrom({ text: 'notes.md is stale', at: 6, back: 7 }, [stale, other], 8)
    expect(box).toEqual({ text: '', at: 8, done: [7] })
    expect(reasonsOf(box, [stale, other])).toEqual([{ mail: 9, reason: 'no command /nope', text: '/nope' }])
  })

  test('stays dismissed on the device that has an older or a newer text', () => {
    const here = dismissed({ text: stale.text, at: 5, back: 7 }, 7)
    expect(reasonsOf(here, [stale])).toEqual([])
    expect(reasonsOf(later({ text: 'newer', at: 20 }, here), [stale])).toEqual([])
    expect(later({ text: 'newer', at: 20 }, here).text).toBe('newer')
  })
})

test('a prompt that reached no session is back with its reason, and a new draft stays', () => {
  expect(withUnsent(empty, 'Ship it', 'The machine is off.', 5)).toEqual({ text: 'Ship it', at: 5, unsent: { reason: 'The machine is off.' } })
  const kept = withUnsent({ text: 'another', at: 2 }, 'Ship it', 'The machine is off.', 5)
  expect(kept.text).toBe('another')
  expect(reasonsOf(kept, [])).toEqual([{ mail: null, reason: 'The machine is off.', text: 'Ship it' }])
  expect(reasonsOf(dismissed(kept, null), [])).toEqual([])
})

test('the first prompt of a session that did not start is back, and the next one starts it', () => {
  const first = { mail: 11, text: 'Fix the invoice', reason: 'Its program exited.', isStart: true as const }
  expect(withRefused(empty, [first], 5)).toEqual({ text: 'Fix the invoice', at: 5, back: 11 })
  expect(isUnstarted([first])).toBe(true)
  expect(isUnstarted([stale])).toBe(false)
})
