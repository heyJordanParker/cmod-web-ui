import { describe, expect, test } from 'bun:test'
import { getSchema, type JSONContent } from '@tiptap/core'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { leaveBlock } from '../src/app/lib/leave-block.js'
import { writtenIn } from '../src/app/lib/draft.js'

const schema = getSchema([StarterKit])

const line = (text = ''): JSONContent => ({ type: 'paragraph', ...(text === '' ? {} : { content: [{ type: 'text', text }] }) })
const code = (text: string): JSONContent => ({ type: 'codeBlock', content: [{ type: 'text', text }] })
const quote = (...content: JSONContent[]): JSONContent => ({ type: 'blockquote', content })
const list = (...content: JSONContent[]): JSONContent => ({ type: 'bulletList', content: [{ type: 'listItem', content }] })

/** A box with the caret at the end of its last line. */
const box = (...content: JSONContent[]) => {
  const doc = schema.nodeFromJSON({ type: 'doc', content })
  return EditorState.create({ doc, selection: TextSelection.atEnd(doc) })
}

const backspace = (state: EditorState): EditorState | undefined => {
  let after: EditorState | undefined
  leaveBlock(state, (tr) => (after = state.apply(tr)))
  return after
}

/** The message once the person presses Backspace this often and writes on. */
const writtenAfter = (state: EditorState, times: number) => {
  const left = Array.from({ length: times }).reduce<EditorState>((now) => backspace(now)!, state)
  return writtenIn(left.apply(left.tr.insertText('my own words')).doc)
}

describe('Backspace on the new line at the end of a block goes on under it', () => {
  test('in code, and in a quote', () => {
    expect(writtenAfter(box(code('a pasted part\n')), 1)).toBe('```\na pasted part\n```\nmy own words')
    expect(writtenAfter(box(quote(line('his words'), line())), 1)).toBe('> his words\n\nmy own words')
  })

  test('in a quote that ends with a list or with code, one block at a time', () => {
    expect(writtenAfter(box(quote(list(line('one')), line())), 1)).toBe('> - one\n\nmy own words')
    expect(writtenAfter(box(quote(code('a part\n'))), 2)).toBe('> ```\n> a part\n> ```\n\nmy own words')
  })

  test('in a list item that holds code', () => {
    expect(writtenAfter(box(list(line('one'), code('a part\n'))), 2).split('\n').at(-1)).toBe('my own words')
  })
})

test('Backspace anywhere else deletes as always', () => {
  expect(backspace(box(code('a pasted part')))).toBeUndefined()
  expect(backspace(box(quote(line('his words'))))).toBeUndefined()
  expect(backspace(box(quote(line())))).toBeUndefined()
  expect(backspace(box(line('one'), line()))).toBeUndefined()
})
