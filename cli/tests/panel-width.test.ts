import { describe, expect, test } from 'bun:test'
import { fitsBeside, panelBounds, panelWidth, searchSize, threadSize } from '../src/shared/panel-width.js'

describe('the width of a panel at the right', () => {
  test('a thread opens at 640 or half the room when none is saved, and the search at 400', () => {
    expect(panelWidth(threadSize, null, 1600)).toBe(640)
    expect(panelWidth(threadSize, null, 1000)).toBe(500)
    expect(panelWidth(searchSize, null, 1600)).toBe(400)
  })

  test('keeps a saved width there is room for', () => {
    expect(panelWidth(threadSize, 520, 1600)).toBe(520)
  })

  test('is never narrower than its least, or wider than leaves the screen beside it its room', () => {
    expect(panelWidth(threadSize, 100, 1600)).toBe(360)
    expect(panelWidth(threadSize, 5000, 1600)).toBe(1280)
    expect(panelWidth(searchSize, 5000, 1000)).toBe(640)
  })

  test('keeps its least in a narrow room', () => {
    expect(panelBounds(threadSize, 500)).toEqual({ min: 360, max: 360 })
  })

  test('a list beside a thread stands there only while both fit', () => {
    expect(fitsBeside(threadSize, 680)).toBe(true)
    expect(fitsBeside(threadSize, 610)).toBe(false)
  })
})
