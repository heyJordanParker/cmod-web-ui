import { Mark, mergeAttributes } from '@tiptap/core'
import type { Mark as MarkOf, Node } from '@tiptap/pm/model'
import { Plugin, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Part, Tag } from '../../shared/mentions.js'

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

/** Turns each tag whose name was edited back into plain text, and frees text typed against a whole one. */
export const freeEdited = (state: EditorState): Transaction | null => {
  const { tr } = state
  for (const { from, text, mark } of tagsIn(state.doc).toReversed()) {
    const { label } = mark.attrs as TagAttrs
    if (text === label) continue
    const to = from + text.length
    if (text.startsWith(label)) tr.removeMark(from + label.length, to, mark)
    else if (text.endsWith(label)) tr.removeMark(from, to - label.length, mark)
    else tr.removeMark(from, to, mark)
  }
  return tr.docChanged ? tr : null
}

/** Where each whole name typed without a pick stands. A picked tag is skipped, and a name in code or in a quote is none. */
export const typedIn = (doc: Node, partsOf: (text: string) => readonly Part[]): { readonly from: number; readonly to: number; readonly tag: Tag }[] => {
  let text = ''
  const lines: { readonly at: number; readonly from: number }[] = []
  doc.descendants((line, offset) => {
    if (line.type.name === 'blockquote' || line.type.spec.code === true) return false
    if (!line.isTextblock) return true
    if (lines.length > 0) text += '\n'
    lines.push({ at: text.length, from: offset + 1 })
    line.forEach((node) => (text += tagOf(node) === undefined && !node.marks.some((mark) => mark.type.name === 'code') ? (node.text ?? '\0') : '\0'.repeat(node.nodeSize)))
    return false
  })
  if (!/[@/#]/.test(text)) return []
  const found: { from: number; to: number; tag: Tag }[] = []
  let at = 0
  for (const part of partsOf(text)) {
    if (part.tag?.kind === 'agent' || part.tag?.kind === 'person' || part.tag?.kind === 'skill' || part.tag?.kind === 'label') {
      const line = lines.findLast((each) => each.at <= at)!
      const from = line.from + at - line.at
      found.push({ from, to: from + part.text.length, tag: part.tag })
    }
    at += part.text.length
  }
  return found
}

/** Draws a whole typed name as the chip its post will show. It stays text, so it is typed on and deleted as text. */
export const typedTags = (partsOf: (text: string) => readonly Part[]) =>
  new Plugin({
    props: {
      decorations: ({ doc }) => DecorationSet.create(doc, typedIn(doc, partsOf).map(({ from, to, tag }) => Decoration.inline(from, to, { 'data-tag': tag.kind, class: 'message-tag' }))),
    },
  })

export const TagMark = Mark.create({
  name: 'tag',
  inclusive: false,
  addAttributes: () => ({ kind: { default: '' }, id: { default: '' }, label: { default: '' }, written: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-tag]' }],
  renderHTML: ({ mark }) => ['span', mergeAttributes({ 'data-tag': mark.attrs['kind'], title: mark.attrs['written'], class: 'message-tag' }), 0],
  addProseMirrorPlugins: () => [new Plugin({ appendTransaction: (changes, _, state) => (changes.some((change) => change.docChanged) ? freeEdited(state) : null) })],
})
