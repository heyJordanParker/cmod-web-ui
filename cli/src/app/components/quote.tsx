import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react'
import { Markdown } from './markdown.js'
import { NamedPost } from './post-quote.js'

const wholeOf = /^> <cite>[^<]*[@#](th_[a-z0-9-]+)<\/cite>$/

function QuoteView({ node, deleteNode }: ReactNodeViewProps) {
  const named = wholeOf.exec(String(node.attrs['written']).trim())?.[1]
  if (named !== undefined)
    return (
      <NodeViewWrapper className="message-quote" data-whole contentEditable={false}>
        <NamedPost id={named} onRemove={() => deleteNode()} />
      </NodeViewWrapper>
    )
  return (
    <NodeViewWrapper className="message-quote" contentEditable={false}>
      <Markdown text={String(node.attrs['written'])} />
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
