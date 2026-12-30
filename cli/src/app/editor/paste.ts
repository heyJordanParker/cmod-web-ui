import { Slice } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { messageLinked } from '../../shared/quotes.js'
import { pastedText } from '../lib/clipboard.js'
import { isLinkable } from '../lib/draft.js'
import type { Content } from './content.js'

/** What a paste does: a message's link quotes it, an address links the selected words, and anything else comes in as the box draws it. */
export const pasteInto = ({ textOf, read }: Content) => (view: EditorView, event: ClipboardEvent): boolean => {
  const { $from, from, to, empty, $to } = view.state.selection
  const { schema, tr } = view.state
  const isCode = $from.parent.type.spec.code === true
  const text = event.clipboardData === null ? '' : isCode ? event.clipboardData.getData('text/plain') : pastedText(event.clipboardData, schema)
  if (text === '') return false
  if (isCode) return view.pasteText(text)
  const linked = $from.parent.content.size === 0 && $from.depth === 1 ? messageLinked(text.trim()) : undefined
  if (linked !== undefined) {
    const at = $from.before()
    const after = tr.replaceWith(at, $from.after(), [schema.nodes['quote']!.create({ written: `> <cite>@${linked}</cite>` }), schema.nodes['paragraph']!.create()])
    after.setSelection(TextSelection.create(after.doc, at + 2))
    view.dispatch(after.scrollIntoView())
    return true
  }
  if (!empty && $from.sameParent($to) && isLinkable(text.trim())) {
    view.dispatch(tr.addMark(from, to, schema.marks['link']!.create({ href: text.trim() })))
    return true
  }
  const { content } = schema.nodeFromJSON(read(text, { around: `${textOf(view.state.doc)} ${text}` }))
  const isInList = $from.depth > 1 && $from.parentOffset === 0 && content.childCount === 1 && content.firstChild!.type.name.endsWith('List')
  const slice = isInList ? Slice.maxOpen(content) : new Slice(content, Number(content.firstChild!.isTextblock), Number(content.lastChild!.isTextblock))
  // Lines put above the cursor's own leave it at the same place of the page, and Chrome then types into the line above. Taking the cursor out makes the editor put it there anew.
  view.dom.ownerDocument.getSelection()?.removeAllRanges()
  view.dispatch(tr.replaceSelection(slice).scrollIntoView())
  return true
}
