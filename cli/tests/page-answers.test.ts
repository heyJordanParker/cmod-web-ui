import { expect, test } from 'bun:test'
import { withChanged } from '../src/shared/page-answers.js'

/** A vote page as pages are written: all its answers in one item. */
const votes = (picks: readonly number[][], notes: readonly string[], situation = 0) => JSON.stringify({ votes: JSON.stringify({ situation, picks, notes }) })

test('a letter typed in a copy that missed five notes of another device replaces none of them', () => {
  const opened = votes([[0], []], ['mine', '', '', '', '', ''])
  const typed = votes([[0], []], ['mine!', '', '', '', '', ''])
  const phone = votes([[0], [2]], ['mine', 'one', 'two', 'three', 'four', 'five'], 4)
  expect(withChanged(opened, typed, phone)).toBe(votes([[0], [2]], ['mine!', 'one', 'two', 'three', 'four', 'five'], 4))
})

test('two devices that both started on an empty page keep the answers of both', () => {
  expect(withChanged('', votes([[1], []], ['', 'from the Mac']), votes([[], [2]], ['from the phone', '']))).toBe(votes([[1], [2]], ['from the phone', 'from the Mac']))
})

test('the last change wins where both changed the same answer, and a cleared answer stays cleared', () => {
  expect(withChanged(votes([], ['a']), votes([], ['later']), votes([], ['earlier']))).toBe(votes([], ['later']))
  expect(withChanged(votes([[1]], ['a']), votes([[]], ['']), votes([[1]], ['a'], 3))).toBe(votes([[]], [''], 3))
})

test('items stay apart, also ones that are only words, and one the page removed is gone', () => {
  expect(withChanged('{"a":"1","b":"x"}', '{"b":"y"}', '{"a":"1","b":"x","c":"[z"}')).toBe('{"b":"y","c":"[z"}')
})
