import { Children, isValidElement, memo, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { TextLink } from './file-preview.js'
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown'
import { referencesIn, refOf, skillHref, type FoundRef } from '../../shared/mentions.js'
import { labelHref } from '../../shared/labels.js'
import { artifactIn } from '../../shared/artifacts.js'
import { isAttachmentHref, pictureSrc } from '../../shared/pictures.js'
import { Hashtag } from './label.js'
import { iconOf, toneOf } from '../lib/constructs.js'
import { checkVersion } from '../lib/version.js'
import { calloutMark, markdownOf, rehypePlugins, remarkPlugins } from '../lib/text.js'
import { Reference } from './mention.js'
import { noticeTooOld } from './notice.js'
import { PostButton } from './press.js'
import { ArtifactView } from './artifact.js'
import { CodeBlock, DiffBlock, ImageAttachment, MermaidBlock } from './rich.js'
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

const Pre: Components['pre'] = ({ node, children }) => {
  const code = node?.children[0]
  if (code === undefined || code.type !== 'element' || code.tagName !== 'code') return <pre>{children}</pre>
  const classes = Array.isArray(code.properties['className']) ? code.properties['className'].map(String) : []
  const language = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? ''
  const meta = String(code.properties['dataMeta'] ?? '')
  const title = /title="([^"]+)"/.exec(meta)?.[1]
  const text = textOf(children).replace(/\n$/, '')
  if (language === 'diff') return <DiffBlock code={text} language={/lang="([^"]+)"/.exec(meta)?.[1]} title={title} />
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

const classOf = (className: unknown) => (typeof className === 'string' ? className : Array.isArray(className) ? className.join(' ') : '')

const clobbered = 'user-content-'

function IconOf({ name: given, children }: { readonly name?: string | undefined; readonly children?: ReactNode }) {
  const name = (given ?? '').replace(clobbered, '')
  const Drawn = iconOf(name)
  return (
    <>
      {Drawn === undefined ? name : <Drawn role="img" aria-label={name} className="inline size-[1.05em] -translate-y-px align-middle" />}
      {children}
    </>
  )
}

const isArtifact = (child: { readonly type: string; readonly tagName?: string; readonly properties?: Readonly<Record<string, unknown>> }) => child.type === 'element' && child.tagName === 'img' && artifactIn(String(child.properties?.['src'] ?? '')) !== undefined

/** An artifact is a block, which no paragraph can hold. */
const Paragraph: Components['p'] = ({ node, children }) => (node?.children.some(isArtifact) === true ? <div className="paragraph">{children}</div> : <p>{children}</p>)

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
  icon: ({ name, children }: { readonly name?: string; readonly children?: ReactNode }) => <IconOf name={name}>{children}</IconOf>,
  button: ({ value, className, children }) => (
    <PostButton value={typeof value === 'string' ? value : undefined} className={classOf(className)}>
      {children}
    </PostButton>
  ),
  img: ({ node: _, src, alt = '', ...rest }) => {
    const artifact = typeof src === 'string' ? artifactIn(src) : undefined
    if (artifact !== undefined) return <ArtifactView id={artifact} title={alt} />
    if (typeof src !== 'string' || src === '') return <UnknownPicture name={alt} />
    return isAttachmentHref(src) ? <ImageAttachment href={src} name={alt} /> : <img src={src} alt={alt} {...rest} />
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
  const key = markdownOf(text, references, skills)
  const kept = drawn.get(key)
  if (kept !== undefined) return kept
  const element = ReactMarkdown({ remarkPlugins, rehypePlugins, components, urlTransform: (url, name) => ((name === 'href' && url.startsWith('attachment:')) || name === 'src' && artifactIn(url) !== undefined ? url : defaultUrlTransform(name === 'src' ? pictureSrc(url) : url)), children: key })
  if (drawn.size >= keptMost) drawn.delete(drawn.keys().next().value ?? '')
  drawn.set(key, element)
  return element
}

type Source = { readonly text: string; readonly references?: readonly FoundRef[] | undefined }

export const Markdown = memo(function Markdown({ text, from }: { readonly text: string; readonly from?: Source | undefined }) {
  const references = from?.references === undefined ? undefined : referencesIn(from.text, from.references, text)
  return <div className="prose-cmod">{drawnOf(text, references, useSkillNames())}</div>
})
