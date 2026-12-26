import { expect, test } from 'bun:test'
import { heldLines } from '../src/shared/places.js'

const asked = { near: [], isCase: false, isWord: false }

test('a line that holds the search is given with its place', () => {
  expect(heldLines('first\nconst review = 1\nlast', { ...asked, text: 'review' })).toEqual({ held: 2, lines: [{ line: 2, text: 'const review = 1', places: [[6, 12]] }] })
})

test('letters inside a longer word count', () => {
  expect(heldLines('open filePreview now', { ...asked, text: 'preview' }).lines).toEqual([{ line: 1, text: 'open filePreview now', places: [[9, 16]] }])
})

test('the lines that hold the whole search stand without those that hold a part', () => {
  expect(heldLines('slop\nslop lint\nlint', { ...asked, text: 'slop lint' }).lines.map(({ line }) => line)).toEqual([2])
})

test('match case and match whole word leave the other lines out', () => {
  const text = 'review\nReview\nreviewer'
  expect(heldLines(text, { ...asked, text: 'Review', isCase: true }).lines.map(({ line }) => line)).toEqual([2])
  expect(heldLines(text, { ...asked, text: 'review', isWord: true }).lines.map(({ line }) => line)).toEqual([1, 2])
})

test('a long line starts shortly before the word', () => {
  const [held] = heldLines(`${'word '.repeat(100)}review and more`, { ...asked, text: 'review' }).lines
  expect(held!.text.slice(...held!.places[0]!)).toBe('review')
  expect(held!.places[0]![0]).toBeLessThan(30)
})

test('a text without the words gives no line', () => {
  expect(heldLines('nothing here', { ...asked, text: 'review' })).toEqual({ held: 0, lines: [] })
})
