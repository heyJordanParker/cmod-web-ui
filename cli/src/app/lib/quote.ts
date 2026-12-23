import { mergeAttributes, Node, textblockTypeInputRule, type JSONContent } from '@tiptap/core'
import type { Node as NodeOf } from '@tiptap/pm/model'
import { linesIn, textFrom } from '../../shared/quotes.js'
import { tagOf } from './tag.js'

/** One line of a quote. Lines that follow each other draw as one quote. */
export const QuotedLine = Node.create({
  name: 'quotedLine',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'div[data-quoted]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-quoted': '', class: 'message-quote' }), 0],
  addInputRules() {
    return [textblockTypeInputRule({ find: /^>\s$/, type: this.type })]
  },
  addKeyboardShortcuts() {
    const leave = (isWanted: (at: { readonly parentOffset: number; readonly parent: NodeOf }) => boolean) => () => {
      const { $from, empty } = this.editor.state.selection
      return empty && $from.parent.type === this.type && isWanted($from) && this.editor.commands.setNode('paragraph')
    }
    return { Backspace: leave(({ parentOffset }) => parentOffset === 0), Enter: leave(({ parent }) => parent.content.size === 0), 'Shift-Enter': leave(({ parent }) => parent.content.size === 0) }
  },
})

/** The text a message box holds, each tag as the message says it. */
export function writtenIn(doc: NodeOf): string {
  const lines: { isQuoted: boolean; text: string }[] = []
  doc.forEach((line) => {
    let text = ''
    line.forEach((node) => (text += String(tagOf(node)?.attrs['written'] ?? node.text ?? '')))
    lines.push({ isQuoted: line.type.name === 'quotedLine', text })
  })
  return textFrom(lines)
}

export const docOf = (text: string, inlineOf: (line: string, isQuoted: boolean) => JSONContent[]): JSONContent => ({
  type: 'doc',
  content: linesIn(text).map((line) => ({ type: line.isQuoted ? 'quotedLine' : 'paragraph', content: inlineOf(line.text, line.isQuoted) })),
})
