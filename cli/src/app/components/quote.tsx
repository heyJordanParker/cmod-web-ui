import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react'
import { messageNamed } from '../../shared/quotes.js'
import { Markdown } from './markdown.js'
import { NamedPost } from './post-quote.js'

function QuoteView({ node, deleteNode }: ReactNodeViewProps) {
  const written = String(node.attrs['written'])
  const named = messageNamed(written)
  if (named !== undefined)
    return (
      <NodeViewWrapper className="message-quote" data-whole contentEditable={false}>
        <NamedPost id={named} onRemove={() => deleteNode()}>
          <Markdown text={written} />
        </NamedPost>
      </NodeViewWrapper>
    )
  return (
    <NodeViewWrapper className="message-quote" contentEditable={false}>
      <Markdown text={written} />
    </NodeViewWrapper>
  )
}

/** A quote in a message box, drawn as the sent post draws it. Backspace on the line under it takes it out. */
export const Quote = Node.create({
  name: 'quote',
  group: 'block',
  atom: true,
  selectable: false,
  addAttributes: () => ({ written: { default: '', rendered: false } }),
  parseHTML: () => [],
  renderHTML: ({ HTMLAttributes }) => ['blockquote', mergeAttributes(HTMLAttributes)],
  renderText: ({ node }) => String(node.attrs['written']),
  addNodeView: () => ReactNodeViewRenderer(QuoteView),
})
