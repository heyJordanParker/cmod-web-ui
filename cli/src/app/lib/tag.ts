import { Mark, mergeAttributes } from '@tiptap/core'
import type { Mark as MarkOf, Node } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { standsAlone, type Part, type Tag } from '../../shared/mentions.js'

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

/** The letters of a name that is no tag now. `isWhole` when it was one, so all of them are the name's own. */
type OwnLetters = { readonly from: number; readonly to: number; readonly isWhole: boolean }

/** Where the name stands that was typed or edited last. It is plain text, and only this says which letters are its own. */
export const ownLetters = new PluginKey<OwnLetters | null>('ownLetters')

const opened = (tr: Transaction): OwnLetters | undefined => {
  let found: OwnLetters | undefined
  tr.mapping.maps.forEach((map, index) =>
    map.forEach((_, __, start, end) => {
      const [from, to] = [tr.mapping.slice(index + 1).map(start, -1), tr.mapping.slice(index + 1).map(end, 1)]
      if (to > from && /[@/#]/.test(tr.doc.textBetween(from, from + 1))) found = { from, to, isWhole: false }
    }),
  )
  return found
}

export const keepOwnLetters = new Plugin<OwnLetters | null>({
  key: ownLetters,
  state: {
    init: () => null,
    apply: (tr, held) => {
      if (!tr.docChanged) return held
      const next = (tr.getMeta(ownLetters) as OwnLetters | undefined) ?? opened(tr)
      if (next !== undefined || held === null) return next ?? null
      const [from, to] = [tr.mapping.map(held.from, 1), tr.mapping.map(held.to, held.isWhole ? -1 : 1)]
      return from < to ? { ...held, from, to } : null
    },
  },
})

/** Turns each tag whose name was edited back into plain text, and frees text typed against a whole one. A Skill or a hashtag with a letter glued to it turns into plain text too, because the sent message reads it as none. */
export const freeEdited = (state: EditorState): Transaction | null => {
  const { tr } = state
  for (const { from, text, mark } of tagsIn(state.doc).toReversed()) {
    const { label, kind } = mark.attrs as TagAttrs
    if (text === label) {
      if (kind === 'skill' || kind === 'label') {
        const to = from + text.length
        const line = state.doc.resolve(from)
        const [before, after] = [state.doc.textBetween(Math.max(line.start(), from - 1), from), state.doc.textBetween(to, Math.min(line.end(), to + 2))]
        if (!standsAlone(kind, before, label, after)) tr.removeMark(from, to, mark).setMeta(ownLetters, { from, to, isWhole: true })
      }
      continue
    }
    const to = from + text.length
    if (text.startsWith(label)) tr.removeMark(from + label.length, to, mark)
    else if (text.endsWith(label)) tr.removeMark(from, to - label.length, mark)
    else tr.removeMark(from, to, mark).setMeta(ownLetters, { from, to, isWhole: true })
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

export const TagMark = Mark.create({
  name: 'tag',
  inclusive: false,
  addAttributes: () => ({ kind: { default: '' }, id: { default: '' }, label: { default: '' }, written: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-tag]' }],
  renderHTML: ({ mark }) => ['span', mergeAttributes({ 'data-tag': mark.attrs['kind'], role: 'mark', class: 'message-tag', draggable: 'true' }), 0],
  addProseMirrorPlugins: () => [keepOwnLetters, new Plugin({ appendTransaction: (changes, _, state) => (changes.some((change) => change.docChanged) ? freeEdited(state) : null) })],
})
