import { describe, expect, test } from 'bun:test'
import { acrossOf, nextAt, nextRow, pushOf, stepOf } from '../src/shared/row-step.js'

test('an arrow key goes one row down or up, and any other key nowhere', () => {
  expect(['ArrowDown', 'ArrowUp', 'Enter'].map((key) => stepOf({ key }))).toEqual([1, -1, 0])
})

test('a list stops at its ends, and starts over only when it loops', () => {
  expect([nextAt(3, 0, 1), nextAt(3, 2, 1), nextAt(3, 0, -1)]).toEqual([1, 2, 0])
  expect([nextAt(3, 2, 1, true), nextAt(3, 0, -1, true)]).toEqual([0, 2])
})

test('with no row picked, an arrow key picks the first', () => {
  expect([nextRow(['a', 'b'], undefined, -1), nextRow(['a', 'b'], 'gone', 1), nextRow([], undefined, 1)]).toEqual(['a', 'a', undefined])
})

describe('a row of pictures', () => {
  const key = (name: string, held = {}) => acrossOf({ key: name, metaKey: false, altKey: false, ctrlKey: false, ...held })
  const push = (deltaX: number, deltaY: number, held = {}) => pushOf({ deltaX, deltaY, shiftKey: false, ctrlKey: false, ...held })

  test('moves with the left and right arrow keys, and leaves the browser its own', () => {
    expect([key('ArrowRight'), key('ArrowLeft'), key('ArrowDown'), key('ArrowLeft', { metaKey: true })]).toEqual([1, -1, 0, 0])
  })

  test('moves with a push sideways, and with Shift on a wheel that only goes up and down', () => {
    expect([push(40, 3), push(-40, 3), push(0, 120, { shiftKey: true }), push(0, -120, { shiftKey: true })]).toEqual([1, -1, 1, -1])
  })

  test('stays when the push goes up or down, is a trembling finger, or zooms', () => {
    expect([push(10, 60), push(3, 0), push(40, 0, { ctrlKey: true })]).toEqual([0, 0, 0])
  })
})
