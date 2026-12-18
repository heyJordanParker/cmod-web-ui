import { Children, isValidElement, memo, type ReactElement, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { linkReferences, refOf } from '../../shared/mentions.js'
import { Reference } from './mention.js'
import { CodeBlock, MermaidBlock } from './rich.js'

const schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'mark', 'kbd', 'ins', 'small', 'details', 'summary', 'progress', 'header', 'cite', 'icon'],
  attributes: {
    ...defaultSchema.attributes,
    mark: ['className', 'class'],
    progress: ['value', 'max', 'className', 'class'],
    details: ['open'],
    header: ['style'],
    icon: ['name'],
    input: ['type', 'checked', 'disabled'],
  },
}

const calloutColors: Readonly<Record<string, string>> = { note: 'var(--info)', tip: 'var(--success)', important: 'var(--merged)', warning: 'var(--warning)', caution: 'var(--destructive)' }

const calloutMark = /^\[!([a-z]+)\][ \t]*([^\n]*)\n?/i

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement(node)) return textOf((node.props as { readonly children?: ReactNode }).children)
  return ''
}

function withoutMark(node: ReactNode): ReactNode {
  if (typeof node === 'string') return node.replace(calloutMark, '')
  if (Array.isArray(node)) {
    const [first, ...rest] = node
    return [withoutMark(first), ...rest]
  }
  if (isValidElement(node)) {
    const element = node as ReactElement<{ readonly children?: ReactNode }>
    return { ...element, props: { ...element.props, children: withoutMark(element.props.children) } }
  }
  return node
}

const Pre: Components['pre'] = ({ node, children }) => {
  const code = node?.children[0]
  if (code === undefined || code.type !== 'element' || code.tagName !== 'code') return <pre>{children}</pre>
  const classes = Array.isArray(code.properties['className']) ? code.properties['className'].map(String) : []
  const language = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? ''
  const meta = (code.data as { readonly meta?: string } | undefined)?.meta ?? ''
  const title = /title="([^"]+)"/.exec(meta)?.[1]
  const text = textOf(children).replace(/\n$/, '')
  return language === 'mermaid' ? <MermaidBlock code={text} title={title} /> : <CodeBlock code={text} language={language} title={title} />
}

const Blockquote: Components['blockquote'] = ({ children }) => {
  const blocks = Children.toArray(children).filter((child) => !(typeof child === 'string' && child.trim() === ''))
  const marked = calloutMark.exec(textOf(blocks[0]).trimStart())
  if (marked === null) return <blockquote>{children}</blockquote>
  const kind = (marked[1] ?? 'note').toLowerCase()
  const title = marked[2]?.trim() || kind.charAt(0).toUpperCase() + kind.slice(1)
  return (
    <div className="callout" style={{ ['--callout' as string]: calloutColors[kind] ?? 'var(--info)' }}>
      <div className="callout-title">{title}</div>
      <div className="prose-cmod">
        {withoutMark(blocks[0])}
        {blocks.slice(1)}
      </div>
    </div>
  )
}

export const Markdown = memo(function Markdown({ text, onLink }: { readonly text: string; readonly onLink?: ((href: string) => boolean) | undefined }) {
  const components: Components = {
    blockquote: Blockquote,
    pre: Pre,
    a: ({ href, children }) => {
      const ref = href === undefined ? undefined : refOf(href)
      if (ref !== undefined) return <Reference {...ref} />
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            if (href !== undefined && onLink?.(href) === true) event.preventDefault()
          }}
        >
          {children}
        </a>
      )
    },
  }
  return (
    <div className="prose-cmod">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, [rehypeSanitize, schema]]} components={components}>
        {linkReferences(text)}
      </ReactMarkdown>
    </div>
  )
})
