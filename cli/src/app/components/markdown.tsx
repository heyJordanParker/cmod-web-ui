import { Part, PlainText } from './part.js'
import { Children, createContext, isValidElement, memo, useContext, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { TextLink } from './file-preview.js'
import type { Element } from 'hast'
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown'
import { referencesIn, refOf, skillHref, type FoundRef } from '../../shared/mentions.js'
import { labelHref } from '../../shared/labels.js'
import { artifactIn } from '../../shared/artifacts.js'
import { pictureSrc } from '../../shared/pictures.js'
import { Hashtag } from './label.js'
import { toneOf } from '../lib/constructs.js'
import { checkVersion } from '../lib/version.js'
import { reads } from '../lib/reading.js'
import { calloutMark, markdownOf, rehypePlugins, remarkPlugins, withQuotesEnded } from '../lib/text.js'
import { Reference } from './mention.js'
import { noticeTooOld } from './notice.js'
import { PostButton } from './press.js'
import { PostQuote } from './post-quote.js'
import { ArtifactView } from './artifact.js'
import { CodeBlock, DiffBlock, MermaidBlock, Picture } from './rich.js'
import { Pill } from './pill.js'
import { SkillChip, useSkillNames } from './skill.js'

const calloutColors: Readonly<Record<string, string>> = { note: 'var(--info)', tip: 'var(--success)', important: 'var(--merged)', warning: 'var(--warning)', caution: 'var(--destructive)' }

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

/** The line of a text a person came for, which its block of code marks. */
export const LineFound = createContext<number | undefined>(undefined)

const linesOf = (node: Element | undefined) => node?.properties['dataLines'] as string | undefined

const Pre: Components['pre'] = ({ node, children }) => {
  const found = useContext(LineFound)
  const code = node?.children[0]
  if (code === undefined || code.type !== 'element' || code.tagName !== 'code') return <pre>{children}</pre>
  const classes = Array.isArray(code.properties['className']) ? code.properties['className'].map(String) : []
  const language = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? ''
  const meta = String(code.properties['dataMeta'] ?? '')
  const title = /title="([^"]+)"/.exec(meta)?.[1]
  const text = textOf(children).replace(/\n$/, '')
  const { start, end } = node?.position ?? {}
  const inside = found !== undefined && start !== undefined && end !== undefined && found > start.line && found < end.line ? found - start.line : undefined
  if (language === 'diff' || language === 'mermaid')
    return (
      <div data-lines={`${start?.line}-${end?.line}`}>
        {language === 'diff' ? <DiffBlock code={text} language={/lang="([^"]+)"/.exec(meta)?.[1]} title={title} /> : <MermaidBlock code={text} title={title} />}
      </div>
    )
  return <CodeBlock code={text} language={language} title={title} line={inside} />
}

const Blockquote: Components['blockquote'] = ({ node, children }) => {
  const blocks = Children.toArray(children).filter((child) => !(typeof child === 'string' && child.trim() === ''))
  const marked = calloutMark.exec(textOf(blocks[0]).trimStart())
  if (marked === null) return <PostQuote quote={node}>{children}</PostQuote>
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

const classOf = (className: unknown) => (typeof className === 'string' ? className : Array.isArray(className) ? className.join(' ') : '')

const isArtifact = (child: { readonly type: string; readonly tagName?: string; readonly properties?: Readonly<Record<string, unknown>> }) => child.type === 'element' && child.tagName === 'img' && artifactIn(String(child.properties?.['src'] ?? '')) !== undefined

/** An artifact is a block, which no paragraph can hold. */
const Paragraph: Components['p'] = ({ node, children }) => (node?.children.some(isArtifact) === true ? <div className="paragraph" data-lines={linesOf(node)}>{children}</div> : <p data-lines={linesOf(node)}>{children}</p>)

/** A picture whose address this page does not know. When a newer version is out, that one draws it, so the page says it is too old. */
function UnknownPicture({ name }: { readonly name: string }) {
  const [isOld, setOld] = useState<boolean>()
  useEffect(() => {
    void checkVersion().then((isBehind) => {
      setOld(isBehind)
      if (isBehind) noticeTooOld()
    })
  }, [])
  return isOld === false ? <img alt={name} /> : <span role="img" aria-label={name} className="block h-40 w-full max-w-md rounded-lg bg-muted-foreground/15" />
}

const components = {
  p: Paragraph,
  blockquote: Blockquote,
  pre: Pre,
  mark: ({ className, children }) => (
    <mark className={classOf(className)} data-tone={toneOf(textOf(children), classOf(className))}>
      {children}
    </mark>
  ),
  /** A message is words, so an icon its writer placed is left out. The words after the tag stand inside it. */
  icon: ({ children }: { readonly children?: ReactNode }) => <>{children}</>,
  button: ({ value, className, children }) => (
    <PostButton value={typeof value === 'string' ? value : undefined} className={classOf(className)}>
      {children}
    </PostButton>
  ),
  img: ({ src, alt = '', width, height }) => {
    const artifact = typeof src === 'string' ? artifactIn(src) : undefined
    if (artifact !== undefined) return <ArtifactView id={artifact} title={alt} />
    if (typeof src !== 'string' || src === '') return <UnknownPicture name={alt} />
    return <Picture href={src} name={alt} width={width} height={height} />
  },
  a: ({ href, children }) => {
    const ref = href === undefined ? undefined : refOf(href)
    if (ref !== undefined) return <Reference {...ref} />
    if (href?.startsWith(skillHref) === true) return <SkillChip name={href.slice(skillHref.length)} />
    if (href?.startsWith(labelHref) === true) return <Hashtag word={href.slice(labelHref.length)} />
    if (href?.startsWith('attachment:') === true) return <Pill id={href.slice('attachment:'.length)} name={textOf(children)} />
    return <TextLink href={href}>{children}</TextLink>
  },
} as Components

const keptMost = 500

const drawn = new Map<string, ReactElement>()

function drawnOf(text: string, references: readonly FoundRef[] | undefined, skills: ReadonlyMap<string, unknown>): ReactElement {
  const key = withQuotesEnded(markdownOf(text, references, skills))
  const kept = drawn.get(key)
  if (kept !== undefined) return kept
  const element = reads(key, () => ReactMarkdown({ remarkPlugins, rehypePlugins, components, urlTransform: (url, name) => ((name === 'href' && url.startsWith('attachment:')) || name === 'src' && artifactIn(url) !== undefined ? url : defaultUrlTransform(name === 'src' ? pictureSrc(url) : url)), children: key }), () => <PlainText text={text} />)
  if (drawn.size >= keptMost) drawn.delete(drawn.keys().next().value ?? '')
  drawn.set(key, element)
  return element
}

type Source = { readonly text: string; readonly references?: readonly FoundRef[] | undefined }

export const Markdown = memo(function Markdown({ text, from }: { readonly text: string; readonly from?: Source | undefined }) {
  const references = from?.references === undefined ? undefined : referencesIn(from.text, from.references, text)
  return (
    <Part name="a text" of={text} plain={() => <PlainText text={text} />}>
      <Drawn text={text} references={references} />
    </Part>
  )
})

const Drawn = ({ text, references }: Source) => <div className="prose-cmod">{drawnOf(text, references, useSkillNames())}</div>
