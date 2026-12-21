import { describe, expect, test } from 'bun:test'
import { iconOf, toneOf } from '../src/app/lib/constructs.js'

describe('the constructs an agent writes in a post, drawn as Claude Code draws them', () => {
  test('a status mark takes its tone from its word, or from its class', () => {
    expect(toneOf('Shipped')).toBe('success')
    expect(toneOf('Passed 12/12')).toBe('success')
    expect(toneOf('Needs you')).toBe('warning')
    expect(toneOf('Blocked')).toBe('danger')
    expect(toneOf('Costs money')).toBe('danger')
    expect(toneOf('Cache')).toBe('info')
    expect(toneOf('Cache', 'success')).toBe('success')
  })

  test('an icon name from the replies rule has an icon, and any other has none', () => {
    expect(iconOf('rocket')).toBeDefined()
    expect(iconOf('arrow-right')).toBeDefined()
    expect(iconOf('dragon')).toBeUndefined()
  })
})
