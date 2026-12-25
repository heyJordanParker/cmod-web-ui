import { liftEmptyBlock } from '@tiptap/pm/commands'
import { type Command, TextSelection } from '@tiptap/pm/state'

/** Takes the empty last line of a code block out of it. A code block holds one text, so its line has to become one of its own first. */
const leaveCode: Command = (state, dispatch) => {
  const { empty, $from } = state.selection
  const { parent } = $from
  if (!empty || parent.type.spec.code !== true || $from.parentOffset !== parent.content.size || !parent.textContent.endsWith('\n')) return false
  const after = $from.after()
  const line = state.schema.nodes['paragraph']!.create()
  const tr = state.tr.insert(after, line).delete($from.pos - 1, $from.pos)
  dispatch?.(tr.setSelection(TextSelection.create(tr.doc, after)).scrollIntoView())
  return true
}

/**
 * Backspace on an empty last line of a block takes the line out of it, one block at a time, so the words go on under it.
 * It holds for every block that can hold a line: a quote, a list, code, and one inside another. The first line of a block is not left this way.
 */
export const leaveBlock: Command = (state, dispatch) => {
  if (leaveCode(state, dispatch)) return true
  const { empty, $from } = state.selection
  if (!empty || $from.parent.content.size > 0 || $from.depth < 2) return false
  const container = $from.node(-1)
  const isLastLine = $from.indexAfter(-1) === container.childCount && $from.index(-1) > 0
  return isLastLine && liftEmptyBlock(state, dispatch)
}
