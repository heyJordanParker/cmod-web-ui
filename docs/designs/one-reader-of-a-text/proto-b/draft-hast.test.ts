import { expect, test } from 'bun:test'
import type { JSONContent } from '@tiptap/core'
import { written, linkableOf } from '../../../../cli/src/app/lib/draft.ts'
import { docOf } from './hast-draft.ts'

const read = (text: string) => docOf(text, (line) => (line === '' ? [] : [{ type: 'text', text: line }])).content!
const shape = (blocks: readonly JSONContent[]): unknown[] => blocks.map(({ type, text, marks, content }) => (type === 'text' ? [text, ...(marks ?? []).map((mark) => mark.type)].join('|') : [type, ...shape(content ?? [])]))

test('bold, italic, struck, and code words are drawn as such', () => {
  expect(shape(read('a **b *c*** ~~d~~ `e`'))).toEqual([['paragraph', 'a ', 'b |bold', 'c|bold|italic', ' ', 'd|strike', ' ', 'e|code']])
})

test('underlined words are drawn as such, with every format in them', () => {
  expect(shape(read('a <u>b **c**</u> <u>`d`</u>'))).toEqual([['paragraph', 'a ', 'b |underline', 'c|underline|bold', ' ', 'd|underline|code']])
  expect(shape(read('- <u>a</u>\n> b <u>c</u>'))).toEqual([['bulletList', ['listItem', ['paragraph', 'a|underline']]], ['blockquote', ['paragraph', 'b ', 'c|underline']]])
})

test('an underline sign with no partner stays text', () => {
  for (const text of ['a <u>b', 'a</u> b', '<u></u>', '`<u>a</u>`', '<U>a</U>', '<u class="x">a</u>', '**a <u>b** c</u>']) expect(written(read(text))).toBe(text)
  expect(shape(read('a <u>b'))).toEqual([['paragraph', 'a <u>b']])
})

test('a star between two letters is the writer\'s own, as in a post', () => {
  const text = 'no f*cking way, *no* f*cking `f*ck` way\n\n```\na f*ck\n```'
  expect(shape(read(text))).toEqual([['paragraph', 'no f*cking way, ', 'no|italic', ' f*cking ', 'f*ck|code', ' way'], ['paragraph'], ['codeBlock', 'a f*ck']])
  expect(written(read(text))).toBe(text)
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

test('a heading and a link are drawn as the post draws them', () => {
  expect(shape(read('## Do **it**\nsee [the *docs*](https://a.b/c) now'))).toEqual([
    ['heading', 'Do ', 'it|bold'],
    ['paragraph', 'see ', 'the |link', 'docs|link|italic', ' now'],
  ])
})

test('an address the box can not write back, and a sign inside a list, stay text', () => {
  expect(shape(read('[a](https://b.c "t") [d](/e) ![f](https://g.h)\n- # x'))).toEqual([['paragraph', '[a](https://b.c "t") [d](/e) ![f](https://g.h)'], ['bulletList', ['listItem', ['paragraph', '# x']]]])
})

test('a draft with a quote inside a list opens as it was typed', () => {
  // On 1.75.1 the first three stopped the page with "Maximum call stack size exceeded".
  for (const text of ['- > a', '1. > a\n   > b\n2. c', '- - > a', '10. x\n    > y\n\n    > z']) expect(written(read(text))).toBe(text)
})

test('a draft is read and written back word for word', () => {
  const drafts = [
    '', 'plain\n\n\nlines', '  indented ', 'text\n', '> a\n\nb', '> a\n\n', '> a\n\n\nb', '> a\n\n> b\n\nc', 'x\n> a', '```\n> not a quote\n\n```\ny', '```ts title="a.ts"\nconst a = 1\n```', 'open\n```\nx',
    '**a** b *c* ~~d~~ `e`', '***a***', '**a\nb**'.replace('\n', ' '), 'snake_case __init__ _x_', '2 * 3 * 4', 'a\\*b', '- a\n- b', '- a\n  - b\n    1. c\n- d\n\ne', '3. a\n4. b', '- [ ] a\n- [x] b',
    '> **a**\n> - b\n\nc', '> [!note] T\n> b\n\nc', '> [a](http://b.c)\n\nd', '| a | b |\n| --- | --- |\n| **c** | d |', '# title\n\nwords', '- name: x\n  value:\n    deep: 1\n- b', 'a\n---\nb', '<details>\nx\n</details>', 'https://a.b/c_d_e',
    '[a.png](attachment:1) **[b.png](attachment:2)**', '### t ##\na\n\n# b', '#1 is not one', '# ', '> # q\n\nx', '- [a](https://b.c)\n- d', '> see [a](https://b.c)\n\nd', '**[a](https://b.c) d**', '[a **b** `c`](https://b.c)', '- a\n\n```\nx\n```\nb', '1. a\n   ```\n   x\n   ```\n2. b',
    '<u>a</u>', 'a<u>b</u>c', '<u>a **b** *c*</u> ~~d~~', '<u>[a](https://b.c)</u>', '- <u>a</u>\n- b', '> <u>a</u>\n\nb', '## <u>a</u>', '<u>a <u>b</u> c</u>',
  ]
  for (const draft of drafts) expect(written(read(draft))).toBe(draft)
})

test('an address typed without its start is a link, and words are not', () => {
  expect(['example.com/a', ' https://a.b/c ', 'localhost:3000', 'two words.com', 'plain', 'jo@example.com', 'https://a.b/(c)'].map(linkableOf)).toEqual(['https://example.com/a', 'https://a.b/c', undefined, undefined, undefined, undefined, undefined])
})

test('an address in brackets is read as the words it is written with', () => {
  // On 1.71.5 each of these took the whole page down while it was typed.
  for (const text of ['ask [me@example.com] now', '[CleanShot@2x.png](attachment:66', '- [me@example.com]']) expect(written(docOf(text, (line) => [{ type: 'text', text: line }]).content)).toBe(text)
})

test('a quote right behind the sign of a list stays as it is written', () => {
  // On 1.73.0 each of these took the whole page down while it was typed.
  for (const text of ['- > a', '1. > a\n   > b\n2. c', '- - > a']) expect(written(read(text))).toBe(text)
})
