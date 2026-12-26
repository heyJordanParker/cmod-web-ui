import { expect, test } from 'bun:test'
import { nextAt, nextRow, stepOf } from '../src/shared/row-step.js'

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
