import { expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { leaveCode } from '../src/app/lib/leave-block.js'
import { writtenIn } from '../src/app/lib/draft.js'

const schema = getSchema([StarterKit])

const typedIn = (code: string, at = code.length) => {
  const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'codeBlock', content: [{ type: 'text', text: code }] }] })
  return EditorState.create({ doc, selection: TextSelection.create(doc, 1 + at) })
}

const backspace = (state: EditorState): EditorState | undefined => {
  let after: EditorState | undefined
  leaveCode(state, (tr) => (after = state.apply(tr)))
  return after
}

test('Backspace on the new line under pasted code goes on as plain text under the block', () => {
  const left = backspace(typedIn('a pasted part\n'))!
  expect(writtenIn(left.apply(left.tr.insertText('my own words')).doc)).toBe('```\na pasted part\n```\nmy own words')
})

test('Backspace anywhere else in code deletes as always', () => {
  expect(backspace(typedIn('a pasted part'))).toBeUndefined()
  expect(backspace(typedIn('one\n\ntwo', 4))).toBeUndefined()
})
