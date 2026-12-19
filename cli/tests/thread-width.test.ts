import { describe, expect, test } from 'bun:test'
import { threadWidth, threadWidthBounds } from '../src/shared/thread-width.js'

describe('the thread panel width', () => {
  test('opens at the old width when none is saved: 640 or half the board', () => {
    expect(threadWidth(null, 1600)).toBe(640)
    expect(threadWidth(null, 1000)).toBe(500)
  })

  test('keeps a saved width the board has room for', () => {
    expect(threadWidth(520, 1600)).toBe(520)
  })

  test('never narrower than the minimum or wider than leaves the list its room', () => {
    const { min, max } = threadWidthBounds(1600)
    expect(threadWidth(100, 1600)).toBe(min)
    expect(threadWidth(5000, 1600)).toBe(max)
    expect(max).toBe(1600 - 320)
  })

  test('a narrow board still gives the panel its minimum', () => {
    expect(threadWidthBounds(500)).toEqual({ min: 360, max: 360 })
  })
})
