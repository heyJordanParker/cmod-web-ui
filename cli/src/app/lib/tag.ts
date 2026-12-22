import { Mark, mergeAttributes } from '@tiptap/core'
import type { Mark as MarkOf, Node } from '@tiptap/pm/model'
import { Plugin, type EditorState, type Transaction } from '@tiptap/pm/state'
import type { Tag } from '../../shared/mentions.js'

/** A tag is its name as text, so it is typed in and deleted letter by letter. `written` is what the message says for it. */
export type TagAttrs = Tag & { readonly label: string; readonly written: string }

export const tagOf = (node: Node | null | undefined): MarkOf | undefined => node?.marks.find((mark) => mark.type.name === 'tag')

export const tagsIn = (doc: Node): { readonly from: number; readonly text: string; readonly mark: MarkOf }[] => {
  const found: { from: number; text: string; mark: MarkOf }[] = []
  doc.descendants((node, pos) => {
    const mark = tagOf(node)
    if (mark !== undefined) found.push({ from: pos, text: node.text ?? '', mark })
  })
  return found
}

/** Turns each tag whose name was edited back into plain text that opens the list, and frees text typed against a whole one. */
export const freeEdited = (state: EditorState): Transaction | null => {
  const { tr } = state
  for (const { from, text, mark } of tagsIn(state.doc).toReversed()) {
    const { label, kind } = mark.attrs as TagAttrs
    if (text === label) continue
    const to = from + text.length
    if (text.startsWith(label)) tr.removeMark(from + label.length, to, mark)
    else if (text.endsWith(label)) tr.removeMark(from, to - label.length, mark)
    else {
      tr.removeMark(from, to, mark)
      if (kind === 'agent' || kind === 'skill' || text[0] !== label[0]) continue
      if (label.startsWith('#')) tr.replaceWith(from, from + 1, state.schema.text('@'))
      else tr.insert(from, state.schema.text('@'))
    }
  }
  return tr.docChanged ? tr : null
}

export const TagMark = Mark.create({
  name: 'tag',
  inclusive: false,
  addAttributes: () => ({ kind: { default: '' }, id: { default: '' }, label: { default: '' }, written: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-tag]' }],
  renderHTML: ({ mark }) => ['span', mergeAttributes({ 'data-tag': mark.attrs['kind'], title: mark.attrs['written'], class: 'message-tag' }), 0],
  addProseMirrorPlugins: () => [new Plugin({ appendTransaction: (changes, _, state) => (changes.some((change) => change.docChanged) ? freeEdited(state) : null) })],
})
