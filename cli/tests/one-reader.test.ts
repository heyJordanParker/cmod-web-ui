import { expect, test } from 'bun:test'
import type { JSONContent } from '@tiptap/core'
import type { Nodes } from 'hast'
import { docOf, written } from '../src/app/lib/draft.js'
import { markdownOf, treeOf } from '../src/app/lib/text.js'

type Run = string

const postMarks: Record<string, string> = { strong: 'bold', em: 'italic', del: 'strike', u: 'underline', code: 'code', a: 'link' }
const postBlocks: Record<string, string> = { blockquote: 'quote', ul: 'list', ol: 'list', li: 'item', pre: 'code' }
const boxBlocks: Record<string, string> = { blockquote: 'quote', bulletList: 'list', orderedList: 'list', listItem: 'item', codeBlock: 'code' }

/** Each run of words with the blocks around it and its marks, as the post draws it. */
function postRuns(node: Nodes, around: readonly string[] = [], marks: readonly string[] = []): Run[] {
  if (node.type === 'text') return node.value.trim() === '' ? [] : [[...around, node.value.trim(), ...[...marks].sort()].join('|')]
  if (node.type !== 'element' && node.type !== 'root') return []
  const tag = node.type === 'element' ? node.tagName : ''
  const inner = postBlocks[tag] === undefined ? around : [...around, postBlocks[tag]!]
  const mark = postMarks[tag] === undefined || tag === 'code' && around.at(-1) === 'code' ? marks : [...marks, postMarks[tag]!]
  return node.children.flatMap((child) => postRuns(child as Nodes, inner, mark))
}

/** The same runs, as the message box draws them. */
function boxRuns(node: JSONContent, around: readonly string[] = []): Run[] {
  if (node.type === 'text') return node.text!.trim() === '' ? [] : [[...around, node.text!.trim(), ...(node.marks ?? []).map(({ type }) => type).sort()].join('|')]
  const inner = boxBlocks[node.type!] === undefined ? around : [...around, boxBlocks[node.type!]!]
  return (node.content ?? []).flatMap((child) => boxRuns(child, inner))
}

const box = (text: string) => docOf(text, (line) => (line === '' ? [] : [{ type: 'text', text: line }]))

test('the box draws each of the five cases as the post does, and writes it back as it was typed', () => {
  const cases = ['one\ntwo', 'a <u>b **c**</u> d', 'no f*cking way, *no*', '1. a\n   > b\n2. c', 'ask [me@example.com] now']
  for (const text of cases) expect(written(box(text).content)).toBe(text)
  for (const text of cases.slice(0, 4)) expect(boxRuns(box(text))).toEqual(postRuns(treeOf(markdownOf(text))))
  // The post links an address in brackets, which has no place in the text, so the box keeps its words.
  expect(boxRuns(box(cases[4]!))).toEqual(['ask [me@example.com] now'])
})

test('a line right under a quote stays two lines as written in the box, where the post ends the quote above it', () => {
  // On the first build of the one reader, the box wrote a blank line between them into 121 of 3160 posts.
  for (const text of ['> a\nb', '> <cite>Jordan, 12-23</cite>\nProblem: c\nModule: d', '- x\n  > a\n  b']) expect(written(box(text).content)).toBe(text)
  expect(boxRuns(box('> a\nb'))).toEqual(['> a', 'b'])
})
