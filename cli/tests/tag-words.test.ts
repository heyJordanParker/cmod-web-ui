import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { wordAt, wordStep } from '../src/app/lib/tag-words.js'

const schema = getSchema([StarterKit])

/** A line with its tags in < >, and the caret and the browser's own end of the step as offsets in it. */
const line = (drawn: string) => {
  const tags: { from: number; to: number }[] = []
  let text = ''
  for (const part of drawn.split(/(<[^>]*>)/)) {
    const name = part.replace(/^<|>$/g, '')
    if (part.startsWith('<')) tags.push({ from: 1 + text.length, to: 1 + text.length + name.length })
    text += name
  }
  const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
  const at = (offset: number) => doc.resolve(offset + 1)
  return { step: (from: number, reach: number) => wordStep(at(from), reach + 1, () => tags) - 1, click: (offset: number) => { const word = wordAt(at(offset), () => tags); return word === undefined ? undefined : text.slice(word.from - 1, word.to - 1) } }
}

describe('a tag is one word of its own', () => {
  test('a step back over a word that touches a tag ends at the tag', () => {
    expect(line('hi <@cmod-web-ui>something').step(24, 13)).toBe(15)
  })

  test('a step on over a word that touches a tag ends at the tag', () => {
    expect(line('some<@dent>').step(0, 9)).toBe(4)
  })

  test('a step from the edge of a tag, or from inside it, goes to its far edge', () => {
    const { step } = line('hi <@cmod-web-ui>something')
    expect([step(15, 13), step(9, 4), step(3, 4), step(9, 12)]).toEqual([3, 3, 15, 15])
  })

  test('a step over a space or a comma takes the tag behind it', () => {
    expect(line('hi <@cmod-web-ui>, ok').step(17, 13)).toBe(3)
    expect(line('hi <@dent> ok').step(2, 4)).toBe(8)
  })

  test('a step that meets no tag stays as the browser makes it', () => {
    expect(line('<@dent> one two').step(13, 10)).toBe(10)
  })

  test('two tags side by side are two words', () => {
    expect(line('<@dent><@cmod>').step(10, 6)).toBe(5)
  })

  test('a double click selects a whole tag, or the word beside it alone', () => {
    const { click } = line('hi <@cmod-web-ui>something ok')
    expect([click(8), click(18), click(26)]).toEqual(['@cmod-web-ui', 'something', undefined])
  })
})
