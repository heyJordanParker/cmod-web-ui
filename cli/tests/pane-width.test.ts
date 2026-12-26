import { describe, expect, test } from 'bun:test'
import { paneBounds, paneWidth } from '../src/shared/pane-width.js'

describe('the width of the open pane', () => {
  test('opens at 640 or half the room when none is saved', () => {
    expect(paneWidth(null, 1600)).toBe(640)
    expect(paneWidth(null, 1000)).toBe(500)
  })

  test('keeps a saved width there is room for', () => {
    expect(paneWidth(520, 1600)).toBe(520)
  })

  test('is never narrower than 360, or wider than leaves the screen beside it 320', () => {
    expect(paneWidth(100, 1600)).toBe(360)
    expect(paneWidth(5000, 1600)).toBe(1280)
  })

  test('keeps its least in a narrow room', () => {
    expect(paneBounds(500)).toEqual({ min: 360, max: 360 })
  })
})
