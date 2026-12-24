import { expect, test } from 'bun:test'
import type { JSONContent } from '@tiptap/core'
import { docOf, written } from '../src/app/lib/draft.js'

const read = (text: string) => docOf(text, (line) => (line === '' ? [] : [{ type: 'text', text: line }])).content!
const shape = (blocks: readonly JSONContent[]): unknown[] => blocks.map(({ type, text, marks, content }) => (type === 'text' ? [text, ...(marks ?? []).map((mark) => mark.type)].join('|') : [type, ...shape(content ?? [])]))

test('bold, italic, struck, and code words are drawn as such', () => {
  expect(shape(read('a **b *c*** ~~d~~ `e`'))).toEqual([['paragraph', 'a ', 'b |bold', 'c|bold|italic', ' ', 'd|strike', ' ', 'e|code']])
})

test('a list, a nested one, and the words after it', () => {
  expect(shape(read('Do:\n- one\n  1. two\n- three\n\nThen'))).toEqual([
    ['paragraph', 'Do:'],
    ['bulletList', ['listItem', ['paragraph', 'one'], ['orderedList', ['listItem', ['paragraph', 'two']]]], ['listItem', ['paragraph', 'three']]],
    ['paragraph', 'Then'],
  ])
})

test('words typed under a list are not part of it', () => {
  expect(written([{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }] }] }, { type: 'paragraph', content: [{ type: 'text', text: 'b' }] }])).toBe('- a\n\nb')
})

test('a space at the edge of bold words stays outside of it', () => {
  const bold = [{ type: 'bold' }]
  expect(written([{ type: 'paragraph', content: [{ type: 'text', text: 'a' }, { type: 'text', text: ' b ', marks: bold }, { type: 'text', text: 'c' }] }])).toBe('a **b** c')
})

test('a draft is read and written back word for word', () => {
  const drafts = [
    '', 'plain\n\n\nlines', '  indented ', 'text\n', '> a\n\nb', '> a\n\n', '> a\n\n\nb', '> a\n\n> b\n\nc', 'x\n> a', '```\n> not a quote\n\n```\ny', '```ts title="a.ts"\nconst a = 1\n```', 'open\n```\nx',
    '**a** b *c* ~~d~~ `e`', '***a***', '**a\nb**'.replace('\n', ' '), 'snake_case __init__ _x_', '2 * 3 * 4', 'a\\*b', '- a\n- b', '- a\n  - b\n    1. c\n- d\n\ne', '3. a\n4. b', '- [ ] a\n- [x] b',
    '> **a**\n> - b\n\nc', '> [!note] T\n> b\n\nc', '> [a](http://b.c)\n\nd', '| a | b |\n| --- | --- |\n| **c** | d |', '# title\n\nwords', '- name: x\n  value:\n    deep: 1\n- b', 'a\n---\nb', '<details>\nx\n</details>', 'https://a.b/c_d_e',
    '[a.png](attachment:1) **[b.png](attachment:2)**', '- a\n\n```\nx\n```\nb', '1. a\n   ```\n   x\n   ```\n2. b',
  ]
  for (const draft of drafts) expect(written(read(draft))).toBe(draft)
})
