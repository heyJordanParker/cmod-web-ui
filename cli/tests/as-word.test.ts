import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorState } from '@tiptap/pm/state'
import { placeAsWord } from '../src/app/editor/as-word.js'
import { TagMark } from '../src/app/lib/tag.js'

const schema = getSchema([StarterKit, TagMark])

/** Places `chip` over the part of `line` between `[` and `]`, and gives the line after it with the cursor as `|`. */
const placed = (line: string, chip: string) => {
  const from = 1 + line.indexOf('[')
  const to = from + line.indexOf(']') - line.indexOf('[') - 1
  const text = line.replace(/[[\]]/g, '')
  const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content: text === '' ? [] : [{ type: 'text', text }] }] })
  const state = EditorState.create({ doc })
  const tr = placeAsWord(state.tr, from, to, schema.text(chip, [schema.marks['bold']!.create()]))
  const out = tr.doc.textContent
  const cursor = tr.selection.head - 1
  return `${out.slice(0, cursor)}|${out.slice(cursor)}`
}

describe('a chip is placed as a word of its own', () => {
  test('a pick at the end of the text gets one space after it, with the cursor after the space', () => {
    expect(placed('see [/shift-le]', '/shift-left')).toBe('see /shift-left |')
  })

  test('a letter typed after the pick stands after that space', () => {
    expect(placed('see [/shift-le]', '/shift-left').replace('|', 'too')).toBe('see /shift-left too')
  })

  test('a pick before a space keeps that one space, and the cursor goes past it', () => {
    expect(placed('ask [@jar] now', '@jarvis')).toBe('ask @jarvis |now')
  })

  test('a chip that lands against a word gets a space before it too', () => {
    expect(placed('do[]dgy', 'shot.png')).toBe('do shot.png |dgy')
  })

  test('a chip at the start of an empty line gets only the space after it', () => {
    expect(placed('[]', 'shot.png')).toBe('shot.png |')
  })

  test('the space after a tag is no part of the tag', () => {
    const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'see @j' }] }] })
    const tr = placeAsWord(EditorState.create({ doc }).tr, 5, 7, schema.text('@jarvis', [schema.marks['tag']!.create({ kind: 'agent', id: 'jarvis', label: 'jarvis' })]))
    const space = tr.doc.resolve(tr.selection.head).nodeBefore
    expect(space?.text).toBe(' ')
    expect(space?.marks).toEqual([])
  })
})
