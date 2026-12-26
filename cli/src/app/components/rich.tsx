import { getFiletypeFromFileName, getHighlighterIfLoaded, preloadHighlighter, type SupportedLanguages } from '@pierre/diffs'
import { FileDiff } from '@pierre/diffs/react'
import * as Dialog from '@radix-ui/react-dialog'
import { Check, Code, Copy, ExternalLink, Maximize2, Workflow, X } from 'lucide-react'
import DOMPurify from 'dompurify'
import { useEffect, useMemo, useRef, useState, type ReactNode, useLayoutEffect } from 'react'
import { filesOf } from '../../shared/fence-diff.js'
import { boxOf } from '../../shared/pictures.js'
import { highlight } from '../lib/highlight.js'
import { pictureSize } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { isOfOldPage } from '../lib/version.js'
import { ZoomablePicture } from './zoomable-picture.js'

function useCopy(text: string) {
  const [isCopied, setCopied] = useState(false)
  useEffect(() => {
    if (!isCopied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [isCopied])
  return { isCopied, copy: () => void navigator.clipboard.writeText(text).then(() => setCopied(true)) }
}

function FenceFrame({ label, tools, children }: { readonly label: string; readonly tools: ReactNode; readonly children: ReactNode }) {
  return (
    <div className="fence my-3 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex h-8 items-center gap-1 border-b border-border pr-1 pl-3 text-xs text-muted-foreground/70">
        <span className="min-w-0 flex-1 truncate font-mono">{label}</span>
        {tools}
      </div>
      {children}
    </div>
  )
}

const tool = 'flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-accent hover:text-foreground'

function CopyButton({ text }: { readonly text: string }) {
  const { isCopied, copy } = useCopy(text)
  return (
    <button type="button" onClick={copy} className={tool} aria-label="Copy">
      {isCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </button>
  )
}

export function CodeBlock({ code, language, title, line }: { readonly code: string; readonly language: string; readonly title: string | undefined; readonly line?: number | undefined }) {
  const [html, setHtml] = useState<string | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const plain = useRef<HTMLPreElement>(null)
  useLayoutEffect(() => {
    if (line === undefined) return
    const at = (body.current ?? plain.current)?.querySelectorAll('.line')[line - 1]
    at?.classList.add('line-found')
    at?.scrollIntoView({ block: 'center' })
    return () => at?.classList.remove('line-found')
  }, [html, line])
  useEffect(() => {
    let isLive = true
    if (language !== '') void highlight(code, language).then((made) => isLive && setHtml(made), () => undefined)
    return () => {
      isLive = false
    }
  }, [code, language])
  return (
    <FenceFrame label={title ?? (language || 'text')} tools={<CopyButton text={code} />}>
      {html === null ? (
        <pre ref={plain} className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed">
          <code>{line === undefined ? code : code.split('\n').map((words, index) => <span key={index} className="line">{`${words}\n`}</span>)}</code>
        </pre>
      ) : (
        <div ref={body} className="shiki-block overflow-x-auto text-[13px] leading-relaxed [&_pre]:!bg-transparent [&_pre]:p-3" dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </FenceFrame>
  )
}

const diffTheme = { light: 'github-light-default', dark: 'github-dark-default' } as const

export const diffOptions = { theme: diffTheme, themeType: 'system', diffStyle: 'unified', overflow: 'wrap', disableLineNumbers: true, hunkSeparators: 'simple', lineDiffType: 'word-alt' } as const

const canDraw = (langs: SupportedLanguages[]) => getHighlighterIfLoaded({ theme: diffTheme, langs }) !== undefined

export function DiffBlock({ code, language, title }: { readonly code: string; readonly language: string | undefined; readonly title: string | undefined }) {
  const [isPlain, setPlain] = useState(false)
  const files = useMemo(() => filesOf(code, { title, language: isPlain ? 'text' : language }), [code, title, language, isPlain])
  const langs = files.map((file) => file.lang ?? getFiletypeFromFileName(file.name))
  const [isReady, setReady] = useState(() => canDraw(langs))
  useEffect(() => {
    if (isReady || files.length === 0) return
    let isLive = true
    void preloadHighlighter({ themes: [diffTheme.light, diffTheme.dark], langs }).then(
      () => isLive && setReady(true),
      () => isLive && setPlain(true),
    )
    return () => {
      isLive = false
    }
  }, [isReady, files])
  return (
    <FenceFrame label={title ?? 'diff'} tools={<CopyButton text={code} />}>
      {isReady && files.length > 0 ? (
        files.map((file, index) => <FileDiff key={`${index} ${file.name}`} fileDiff={file} options={{ ...diffOptions, disableFileHeader: files.length === 1 }} disableWorkerPool />)
      ) : (
        <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
          <code>{code}</code>
        </pre>
      )}
    </FenceFrame>
  )
}

const purifier = DOMPurify(window)

const cleanSvg = (svg: string): Node => purifier.sanitize(svg, { FORBID_ATTR: ['href', 'xlink:href', 'src', 'srcset'], FORBID_TAGS: ['a', 'image', 'foreignObject', 'style'], USE_PROFILES: { svg: true, svgFilters: true }, RETURN_DOM_FRAGMENT: true }) ?? document.createDocumentFragment()

function typeOf<Type>(detect: (code: string) => Type | null, code: string): Type | null {
  try {
    return detect(code)
  } catch {
    return null
  }
}

async function drawnByMermaid(code: string): Promise<string> {
  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({ startOnLoad: false, theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default', securityLevel: 'strict', fontFamily: 'inherit' })
  return (await mermaid.render(`mermaid${crypto.randomUUID()}`, code)).svg
}

function Diagram({ code, onError, className }: { readonly code: string; readonly onError: (message: string) => void; readonly className?: string }) {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let isLive = true
    let mounted: { destroy: () => void } | undefined
    const failed = async (error: unknown) => {
      const message = (await isOfOldPage(error)) ? '' : error instanceof Error ? error.message : String(error)
      if (isLive) onError(message)
    }
    void import('pele/lazy')
      .then(async ({ detectType, load, mount }) => {
        const type = typeOf(detectType, code)
        if (type === null) {
          const svg = await drawnByMermaid(code)
          if (isLive && container.current !== null) container.current.innerHTML = svg
          return
        }
        await load(type)
        if (isLive && container.current !== null) mounted = mount(container.current, code, { links: false, images: false, zoom: false, autoDirection: false, sanitize: cleanSvg, onError: (error) => void failed(error) })
      })
      .catch(failed)
    return () => {
      isLive = false
      mounted?.destroy()
    }
  }, [code])
  return <div ref={container} className={cn('flex w-full justify-center [&_svg]:max-w-full', className)} />
}

export function MermaidBlock({ code, title }: { readonly code: string; readonly title: string | undefined }) {
  const [error, setError] = useState<string | null>(null)
  const [isCode, setCode] = useState(false)
  const [isWide, setWide] = useState(false)
  useEffect(() => setError(null), [code])
  return (
    <FenceFrame
      label={title ?? 'diagram'}
      tools={
        <>
          {error === null && (
            <button type="button" onClick={() => setCode(!isCode)} className={tool} aria-label={isCode ? 'Show the diagram' : 'Show the code'} title={isCode ? 'Diagram' : 'Code'}>
              {isCode ? <Workflow className="size-3.5" /> : <Code className="size-3.5" />}
            </button>
          )}
          {error === null && (
            <button type="button" onClick={() => setWide(true)} className={tool} aria-label="Expand">
              <Maximize2 className="size-3.5" />
            </button>
          )}
          <CopyButton text={code} />
        </>
      }
    >
      {isCode || error !== null ? (
        <>
          {error !== null && error !== '' && <p className="border-b border-border px-3 py-1.5 text-xs text-destructive">{error}</p>}
          <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed">
            <code>{code}</code>
          </pre>
        </>
      ) : (
        <button type="button" onClick={() => setWide(true)} aria-label="Expand the diagram" className="block min-h-24 w-full cursor-zoom-in overflow-x-auto p-4">
          <Diagram code={code} onError={setError} />
        </button>
      )}
      <Lightbox open={isWide} onOpenChange={setWide} title={title ?? 'Diagram'}>
        <Diagram code={code} onError={setError} className="size-full items-center overflow-auto [&_svg]:max-h-full" />
      </Lightbox>
    </FenceFrame>
  )
}

export function Lightbox({ open, onOpenChange, title, href, children }: { readonly open: boolean; readonly onOpenChange: (open: boolean) => void; readonly title: string; readonly href?: string | undefined; readonly children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/85" />
        <Dialog.Content
          onOpenAutoFocus={(event) => {
            const picture = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-zoomable]')
            if (picture === null) return
            event.preventDefault()
            picture.focus()
          }}
          className="fixed inset-3 z-50 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl outline-none md:inset-8">
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border pr-2 pl-4 text-[13px]">
            <Dialog.Title className="min-w-0 flex-1 truncate font-medium">{title}</Dialog.Title>
            <Dialog.Description className="sr-only">{title}, full size</Dialog.Description>
            {href !== undefined && (
              <a href={href} target="_blank" rel="noreferrer" className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Open in a new tab">
                <ExternalLink className="size-4" />
              </a>
            )}
            <Dialog.Close className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 p-4 md:p-6">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** A picture in a post, one of the Board or of any web address. */
export function Picture({ href, name, width, height }: { readonly href: string; readonly name: string; readonly width?: number | string | undefined; readonly height?: number | string | undefined }) {
  const [open, setOpen] = useState(false)
  const [isDrawn, setDrawn] = useState(false)
  const size = pictureSize(href)
  return (
    <>
      <button type="button" onClick={({ currentTarget }) => currentTarget.closest('a') === null && setOpen(true)} className="block w-fit max-w-[min(100%,480px)] cursor-zoom-in overflow-hidden rounded-lg border border-border">
        <img src={href} alt={name} width={width} height={height} loading="lazy" onLoad={() => setDrawn(true)} onError={() => setDrawn(true)} style={size && boxOf(size)} className={cn('max-h-[420px] max-w-full object-contain', !isDrawn && 'bg-muted-foreground/15 motion-safe:animate-skeleton')} />
      </button>
      <Lightbox open={open} onOpenChange={setOpen} title={name} href={href}>
        <ZoomablePicture src={href} name={name} />
      </Lightbox>
    </>
  )
}

export function ArtifactAttachment({ href, name, size, isPdf }: { readonly href: string; readonly name: string; readonly size: string; readonly isPdf: boolean }) {
  const [open, setOpen] = useState(false)
  const [isLoaded, setLoaded] = useState(false)
  return (
    <div className={cn('w-full max-w-3xl overflow-hidden rounded-lg border border-border bg-card')}>
      <div className="flex h-8 items-center gap-1 border-b border-border pr-1 pl-3 text-xs text-muted-foreground/70">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="mr-1">{size}</span>
        <button type="button" onClick={() => setOpen(true)} className={tool} aria-label="Expand">
          <Maximize2 className="size-3.5" />
        </button>
        <a href={href} target="_blank" rel="noreferrer" className={tool} aria-label="Open in a new tab">
          <ExternalLink className="size-3.5" />
        </a>
      </div>
      <iframe src={href} title={name} sandbox={isPdf ? undefined : 'allow-scripts'} loading="lazy" onLoad={() => setLoaded(true)} className={cn('h-[320px] w-full bg-transparent [color-scheme:dark] transition-opacity duration-150', isLoaded ? 'opacity-100' : 'opacity-0')} />
      <Lightbox open={open} onOpenChange={setOpen} title={name} href={href}>
        <iframe src={href} title={name} sandbox={isPdf ? undefined : 'allow-scripts'} className="size-full rounded-lg bg-transparent [color-scheme:dark]" />
      </Lightbox>
    </div>
  )
}
