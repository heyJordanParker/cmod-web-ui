import { describe, expect, test } from 'bun:test'
import { barParts, paceOf, paceText, until } from '../src/shared/pool-bar.js'

describe('a usage bar, drawn as the status line draws the pool', () => {
  test('under pace fills to used, and the headroom up to even pace shows as a track', () => {
    expect(barParts(0.3, 0.5)).toEqual({ fill: 0.3, over: 0, track: 0.5, isNearlyEmpty: false })
  })

  test('over pace fills to even pace, and the part beyond it is the over part', () => {
    expect(barParts(0.56, 0.48)).toEqual({ fill: 0.48, over: 0.08, track: 0.48, isNearlyEmpty: false })
  })

  test('at 95% used the bar is nearly empty', () => {
    expect(barParts(0.96, 0.9).isNearlyEmpty).toBe(true)
  })

  test('with no even pace known, the bar fills to used', () => {
    expect(barParts(0.4, undefined)).toEqual({ fill: 0.4, over: 0, track: 0, isNearlyEmpty: false })
  })
})

describe('what the pool says, in the words of the terminal', () => {
  test('a pace is even within 5%, and far over from 25%', () => {
    expect([-0.62, 0.05, 0.06, 0.26].map(paceOf)).toEqual(['under', 'even', 'over', 'far over'])
    expect([-0.62, 0.001, 0.19].map(paceText)).toEqual(['62% under pace', 'on pace', '19% over pace'])
  })

  test('the next refill is in minutes, hours, or days', () => {
    expect(['2026-12-26T01:30:00Z', '2026-12-26T06:28:00Z', '2026-12-28T17:00:00Z'].map((at) => until(at, '2026-12-26T01:00:00Z'))).toEqual(['30m', '5h 28m', '3d'])
  })
})
