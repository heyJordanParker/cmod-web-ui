import { expect, test } from 'bun:test'
import { encodeMentions } from '../src/shared/mentions.js'
import { linesIn, textFrom, withQuote } from '../src/shared/quotes.js'

test('a quote, words, a second quote, and words read in that order', () => {
  const first = `${withQuote('', 'one\n\ntwo')}about one`
  const both = `${withQuote(first, 'three')}about three`
  expect(both).toBe('> one\n>\n> two\n\nabout one\n\n> three\n\nabout three')
})

test('the box draws a draft and writes the same draft', () => {
  for (const text of ['', 'plain\n\n\nlines', '> a\n\nb', '> a\n\n', '> a\n\n\nb', '> a\n\n> b\n\nc', 'x\n> a', '```\n> not a quote\n\n```\ny']) expect(textFrom(linesIn(text))).toBe(text)
})

test('words typed right under a quote are not part of it', () => {
  expect(textFrom(linesIn('> a\nmine'))).toBe('> a\n\nmine')
})

test('two quotes in a row stay two', () => {
  expect(withQuote(withQuote('', 'a'), 'b')).toBe('> a\n\n> b\n\n')
})

test('a quote of another post names it', () => {
  expect(withQuote('', 'a', { post: 'th_x-1' })).toBe('> a\n>\n> #th_x-1\n\n')
})

test('a quote of an agent the reply would not reach tags that agent, and the tag is sent', () => {
  const draft = withQuote('', 'a', { post: 'th_x-1', agent: 'person+ag_2' })
  expect(encodeMentions(draft, [])).toBe('> a\n>\n> @[person+ag_2] #th_x-1\n\n')
})

test('a name in a quote tags nobody, and one the writer types does', () => {
  const sessions = [{ id: '11111111-1111-4111-8111-111111111111', title: 'cmod', lastAt: '', agent: 'ag_1' }]
  expect(encodeMentions('> ask @cmod\n\n@cmod yes', sessions)).toBe('> ask @cmod\n\n@[person+ag_1] yes')
})
