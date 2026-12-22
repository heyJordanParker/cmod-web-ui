import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { FileText, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react'
import { isMarkdown, linkedFile } from '../../shared/files.js'
import { queries } from '../lib/query.js'
import { withoutFrontMatter } from '../lib/text.js'
import { ago } from '../lib/time.js'
import { Markdown } from './markdown.js'
import { OpenVersion } from './post-versions.js'
import { CodeBlock } from './rich.js'
import { Button } from './ui/button.js'
import { Loading } from './loading.js'

type Origin = { readonly session?: string | undefined; readonly beside?: string | undefined }

/** Where the text around a link came from: the session that wrote it, and the open file it stands in. */
export const LinkOrigin = createContext<Origin>({})

export function TextLink({ href, children }: { readonly href: string | undefined; readonly children?: ReactNode }) {
  const { session, beside } = useContext(LinkOrigin)
  const navigate = useNavigate()
  const file = linkedFile(href, beside)
  if (file === undefined)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    )
  return (
    <button type="button" title={file} className="file-link" onClick={(event) => (event.stopPropagation(), void navigate({ to: '.', search: (before) => ({ ...before, file, from: session, version: undefined }) }))}>
      <FileText />
      {children}
    </button>
  )
}

const headingsOf = (text: string) => [...text.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').matchAll(/^(#{1,3})\s+(.+)$/gm)].map((match) => ({ level: match[1]?.length ?? 1, title: (match[2] ?? '').replace(/[`*_]/g, '') }))

function MarkdownFile({ text }: { readonly text: string }) {
  const body = useRef<HTMLDivElement>(null)
  const headings = headingsOf(text)
  return (
    <div className="mx-auto flex w-full justify-center gap-8 px-5 py-6 md:px-8">
      <div ref={body} className="max-w-[720px] min-w-0 flex-1">
        <Markdown text={text} />
      </div>
      {headings.length > 2 && (
        <nav className="sticky top-6 hidden max-h-[calc(100dvh-7rem)] w-44 shrink-0 self-start overflow-y-auto @4xl:block" aria-label="Headings">
          {headings.map(({ level, title }, index) => (
            <button key={`${index} ${title}`} type="button" onClick={() => body.current?.querySelectorAll('h1, h2, h3')[index]?.scrollIntoView({ block: 'start' })} style={{ paddingLeft: (level - 1) * 10 }} className="block w-full truncate py-1 text-left text-xs text-muted-foreground hover:text-foreground">
              {title}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

export function FilePreview() {
  const { file, from, version } = useSearch({ strict: false }) as { readonly file?: string; readonly from?: string; readonly version?: string }
  if (file !== undefined) return <OpenFile key={file} path={file} from={from} />
  return version === undefined ? null : <OpenVersion key={version} place={version} />
}

/** Covers the sidebar and the channel up to the open thread, until Esc or its button closes it. */
export function Preview({ icon, title, detail, close, children }: { readonly icon: ReactNode; readonly title: string; readonly detail: string; readonly close: string; readonly children: ReactNode }) {
  const navigate = useNavigate()
  const onClose = useCallback(() => void navigate({ to: '.', search: (before) => ({ ...before, file: undefined, from: undefined, version: undefined }) }), [navigate])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.shiftKey || document.querySelector('[role=dialog]:not([hidden]), [role=menu], [role=option]') !== null) return
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return (
    <section aria-label={title} className="file-preview fixed inset-0 z-40 flex flex-col border-border bg-background lg:border-r lg:shadow-2xl">
      <div className="flex shrink-0 items-center gap-2.5 border-b border-border px-4 pt-[calc(env(safe-area-inset-top)+0.375rem)] pb-1.5">
        <span className="shrink-0 text-muted-foreground [&>svg]:size-4">{icon}</span>
        <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center leading-tight">
          <span className="truncate text-[15px] font-bold">{title}</span>
          <span className="truncate text-xs text-muted-foreground">{detail}</span>
        </div>
        <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label={close} title="Close (Esc)">
          <X />
        </Button>
      </div>
      <div className="@container min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  )
}

function OpenFile({ path, from }: { readonly path: string; readonly from: string | undefined }) {
  const file = useQuery(queries.file(path, from))
  const name = file.data?.name ?? path.split('/').at(-1) ?? path
  return (
    <Preview icon={<FileText />} title={name} detail={file.data === undefined ? path : `${file.data.place} on ${file.data.machine}, changed ${ago(file.data.changedAt)} ago`} close="Close the file">
      {file.isPending && <Loading rows={8} className="px-5 py-6 md:px-8" />}
      {file.isError && <p className="px-5 py-6 text-[13px] text-destructive md:px-8">{file.error.message}</p>}
      {file.data !== undefined && (
        <LinkOrigin value={{ session: from, beside: file.data.path }}>
          {isMarkdown(name) ? (
            <MarkdownFile text={withoutFrontMatter(file.data.text)} />
          ) : (
            <div className="px-4 py-4">
              <CodeBlock code={file.data.text} language={name.split('.').at(-1) ?? ''} title={name} />
            </div>
          )}
        </LinkOrigin>
      )}
    </Preview>
  )
}
