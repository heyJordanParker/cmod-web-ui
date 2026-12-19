import { describe, expect, test } from 'bun:test'
import { barParts } from '../src/shared/pool-bar.js'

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
