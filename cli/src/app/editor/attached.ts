import type { Editor, Range } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import type { Placed } from '../../shared/attachments.js'
import { placeAsWord } from './as-word.js'

/** Puts the pills of files at the cursor, or where they were dropped. */
export function putFiles(editor: Editor, files: readonly Placed[], at?: { readonly left: number; readonly top: number }): void {
  const { state, view } = editor
  const place = at === undefined ? undefined : view.posAtCoords(at)?.pos
  const [from, to] = place === undefined ? [state.selection.from, state.selection.to] : [place, place]
  const tr = closeHistory(state.tr)
  placeAsWord(tr, from, to, files.map(({ id, name }) => state.schema.nodes['attachment']!.create({ id, name })))
  view.dispatch(tr.scrollIntoView())
  view.focus()
}

/** Takes the pill of a file out of the text. */
export function takeFileOut(editor: Editor, file: string): void {
  const tr = closeHistory(editor.state.tr)
  const gone: Range[] = []
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'attachment' && node.attrs['id'] === file) gone.push({ from: pos, to: pos + node.nodeSize })
  })
  for (const { from, to } of gone.toReversed()) tr.delete(from, to)
  editor.view.dispatch(tr)
  editor.view.focus()
}
