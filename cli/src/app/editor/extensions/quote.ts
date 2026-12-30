import { Extension } from '@tiptap/core'
import { leaveBlock } from '../../lib/leave-block.js'

/** Backspace at the start of the line under a quote takes the quote out whole. */
export const QuoteOut = Extension.create({
  name: 'quoteOut',
  addKeyboardShortcuts: () => ({
    Backspace: ({ editor }) => {
      const { empty, $from } = editor.state.selection
      if (!empty || $from.parentOffset > 0 || $from.depth !== 1) return false
      const at = $from.before()
      const above = editor.state.doc.resolve(at).nodeBefore
      return above?.type.name === 'blockquote' && editor.commands.deleteRange({ from: at - above.nodeSize, to: at })
    },
  }),
})

/** It goes before what a list, a quote, and code do on Backspace, so all of them are left the same way. */
export const LeaveBlock = Extension.create({
  name: 'leaveBlock',
  priority: 1000,
  addKeyboardShortcuts: () => ({ Backspace: ({ editor }) => leaveBlock(editor.state, editor.view.dispatch) }),
})
