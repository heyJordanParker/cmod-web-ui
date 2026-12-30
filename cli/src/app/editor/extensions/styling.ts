import { InputRule, markInputRule } from '@tiptap/core'
import { Bold, starInputRegex } from '@tiptap/extension-bold'
import { Heading } from '@tiptap/extension-heading'
import { Italic, starInputRegex as italicStarInputRegex } from '@tiptap/extension-italic'
import { StarterKit } from '@tiptap/starter-kit'

/** What the box draws itself. Everything else a post can hold stays the Markdown it is written as. */
export const Styling = StarterKit.configure({ heading: false, horizontalRule: false, hardBreak: false, link: false, dropcursor: false, gapcursor: false, trailingNode: false, bold: false, italic: false })

/** A sign and a space open a heading on a line of its own. In a list or a quote they stay text, as a message can't say it there. Backspace at its start makes it plain again. */
export const LineHeading = Heading.extend({
  addKeyboardShortcuts: () => ({
    Backspace: ({ editor }) => editor.state.selection.empty && editor.state.selection.$from.parentOffset === 0 && editor.isActive('heading') && editor.commands.setParagraph(),
  }),
  addInputRules() {
    return [
      new InputRule({
        find: /^(#{1,6}) $/,
        handler: ({ state, range, match, chain }) => {
          const { parent, depth } = state.doc.resolve(range.from)
          if (parent.type.name !== 'paragraph' || depth !== 1) return null
          chain().deleteRange(range).setNode('heading', { level: match[1]!.length }).run()
          return undefined
        },
      }),
    ]
  },
})
export const StarBold = Bold.extend({ addInputRules() { return [markInputRule({ find: starInputRegex, type: this.type })] } })
export const StarItalic = Italic.extend({ addInputRules() { return [markInputRule({ find: italicStarInputRegex, type: this.type })] } })
