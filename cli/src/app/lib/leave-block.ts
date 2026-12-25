import { type Command, TextSelection } from '@tiptap/pm/state'

/** Backspace on an empty last line of a code block takes the line out of the block, as it does in a quote. The words go on under the block. */
export const leaveCode: Command = (state, dispatch) => {
  const { empty, $from } = state.selection
  const { parent } = $from
  if (!empty || parent.type.spec.code !== true || $from.parentOffset !== parent.content.size || !parent.textContent.endsWith('\n')) return false
  const after = $from.after()
  const line = state.schema.nodes['paragraph']!.create()
  const tr = state.tr.insert(after, line).delete($from.pos - 1, $from.pos)
  dispatch?.(tr.setSelection(TextSelection.create(tr.doc, after)).scrollIntoView())
  return true
}
