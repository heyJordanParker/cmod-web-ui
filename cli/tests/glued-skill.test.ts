import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorState } from '@tiptap/pm/state'
import { freeEdited, TagMark, tagsIn } from '../src/app/lib/tag.js'

const schema = getSchema([StarterKit, TagMark])

/** The box after a tag of `kind` named `label` was picked, with `before` and `after` typed against it. */
const chipsIn = (kind: 'skill' | 'label', before: string, label: string, after: string): string[] => {
  const tag = schema.marks['tag']!.create({ kind, id: label.slice(1), label, written: label })
  const content = [before === '' ? null : { type: 'text', text: before }, { type: 'text', text: label, marks: [tag.toJSON()] }, after === '' ? null : { type: 'text', text: after }].filter((node) => node !== null)
  const state = EditorState.create({ doc: schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content }] }) })
  const freed = freeEdited(state)
  return tagsIn((freed === null ? state : state.apply(freed)).doc).map(({ text }) => text)
}

describe('a Skill or a hashtag is a chip only while the sent message reads it as one', () => {
  test('letters typed against a Skill turn it into plain text', () => {
    expect(chipsIn('skill', '', '/skill-creator:skill-creator', 'asfd')).toEqual([])
    expect(chipsIn('skill', 'see ', '/shift-left', 'too')).toEqual([])
  })

  test('a mark after a Skill keeps it a chip', () => {
    for (const after of ['.', ',', '?', '!', ')', ' now', '']) expect(chipsIn('skill', 'run ', '/shift-left', after)).toEqual(['/shift-left'])
  })

  test('a dot that starts a word after a Skill turns it into plain text', () => {
    expect(chipsIn('skill', '', '/shift-left', '.ts')).toEqual([])
  })

  test('a letter right before a Skill turns it into plain text', () => {
    expect(chipsIn('skill', 'see', '/shift-left', ' now')).toEqual([])
  })

  test('letters typed against a hashtag turn it into plain text, and a mark does not', () => {
    expect(chipsIn('label', '', '#report', 'ing')).toEqual([])
    expect(chipsIn('label', '', '#report', '.')).toEqual(['#report'])
  })
})
