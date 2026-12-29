import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { FileText, Folder, FolderTree, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { isMarkdown, linkedCommit, linkedFile } from '../../shared/files.js'
import { queries } from '../lib/query.js'
import { headingsOf, withoutFrontMatter } from '../lib/text.js'
import { Age } from './time.js'
import { LineFound, Markdown } from './markdown.js'
import { PaneBar, useEscape } from './pane.js'
import { OpenVersion } from './post-versions.js'
import { CodeBlock } from './rich.js'
import { DiffView } from './diff-view.js'
import { FileTree } from './file-tree.js'
import { Button } from './ui/button.js'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js'
import { ZoomablePicture } from './zoomable-picture.js'
import { Loading } from './loading.js'
import { CoveredFrame } from './covered-frame.js'

type Origin = { readonly session?: string | undefined; readonly beside?: string | undefined }

/** Where the text around a link came from: the session that wrote it, and the open file it stands in. */
export const LinkOrigin = createContext<Origin>({})

export function TextLink({ href, children }: { readonly href: string | undefined; readonly children?: ReactNode }) {
  const { session, beside } = useContext(LinkOrigin)
  const navigate = useNavigate()
  const commit = linkedCommit(href)
  const checkouts = useQuery({ ...queries.looks(), enabled: commit !== undefined }).data?.checkouts
  // A commit of a repository this computer does not hold opens on GitHub.
  const checkout = commit === undefined ? undefined : checkouts?.[commit.repository]
  const file = checkout ?? linkedFile(href, beside)
  if (file === undefined)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    )
  return (
    <button type="button" title={checkout === undefined ? file : href} className="file-link" onClick={(event) => (event.stopPropagation(), void navigate({ to: '.', search: (before) => ({ ...before, file, from: commit === undefined ? session : undefined, diff: commit?.hash, version: undefined }) }))}>
      {children}
    </button>
  )
}

function MarkdownFile({ text, line }: { readonly text: string; readonly line: number | undefined }) {
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (line === undefined) return
    const at = [...(body.current?.querySelectorAll('[data-lines]') ?? [])].findLast((block) => {
      const [first = 0, last = 0] = (block.getAttribute('data-lines') ?? '').split('-').map(Number)
      return first <= line && line <= last
    })
    if (at === undefined || at.querySelector('.line-found') !== null) return
    at.classList.add('line-found')
    at.scrollIntoView({ block: 'start' })
    return () => at.classList.remove('line-found')
  }, [text, line])
  const headings = headingsOf(text)
  return (
    <div className="mx-auto flex w-full justify-center gap-8 px-5 py-6 md:px-8">
      <div ref={body} className="max-w-[720px] min-w-0 flex-1">
        <LineFound value={line}>
          <Markdown text={text} />
        </LineFound>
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
  const { file, line, from, diff, version } = useSearch({ strict: false }) as { readonly file?: string; readonly line?: number; readonly from?: string; readonly diff?: string; readonly version?: string }
  if (file !== undefined) return <OpenFile path={file} line={line} from={from} diff={diff} />
  return version === undefined ? null : <OpenVersion key={version} place={version} />
}

/** A pane that lies over the sidebar and the list, beside the one that is open at the right, until Esc or its cross closes it. */
export function Preview({ icon, title, detail, tools, children }: { readonly icon: ReactNode; readonly title: string; readonly detail: ReactNode; readonly tools?: ReactNode; readonly children: ReactNode }) {
  const navigate = useNavigate()
  const onClose = useCallback(() => void navigate({ to: '.', search: (before) => ({ ...before, file: undefined, line: undefined, from: undefined, diff: undefined, version: undefined }) }), [navigate])
  useEscape(onClose, true)
  return (
    <section aria-label={title} className="file-preview fixed inset-0 z-40 flex flex-col border-border bg-background lg:border-r lg:shadow-2xl">
      <PaneBar icon={icon} title={title} detail={detail} onClose={onClose}>
        {tools}
      </PaneBar>
      <div className="@container min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  )
}

type Opened = Awaited<ReturnType<NonNullable<ReturnType<typeof queries.file>['queryFn']>>>

const treeKept = 'file-tree'

function Content({ file, from, line }: { readonly line: number | undefined; readonly file: Exclude<Opened, { kind: 'folder' }>; readonly from: string | undefined }) {
  if (file.kind === 'picture') return <ZoomablePicture src={file.src} name={file.name} />
  if (file.kind === 'pdf') return <CoveredFrame src={file.src} title={file.name} className="size-full" />
  const shown = withoutFrontMatter(file.text)
  const frontMatter = file.text.slice(0, file.text.length - shown.length).split('\n').length - 1
  return (
    <LinkOrigin value={{ session: from, beside: file.path }}>
      {isMarkdown(file.name) ? (
        <MarkdownFile text={shown} line={line === undefined ? undefined : line - frontMatter} />
      ) : (
        <div className="px-4 py-4">
          <CodeBlock code={file.text} language={file.name.split('.').at(-1) ?? ''} title={file.name} line={line} />
        </div>
      )}
    </LinkOrigin>
  )
}

function OpenFile({ path, line, from, diff }: { readonly path: string; readonly line: number | undefined; readonly from: string | undefined; readonly diff: string | undefined }) {
  const navigate = useNavigate()
  const read = useQuery({ ...queries.file(path, from), placeholderData: (before) => before })
  const file = read.data
  const tree = useQuery({ ...queries.tree(file?.on ?? '', file?.root ?? ''), enabled: file !== undefined })
  const [isTreeOpen, setTreeOpen] = useState(() => localStorage.getItem(treeKept) === 'open')
  const isFolder = file?.kind === 'folder'
  const isDiff = diff !== undefined && file !== undefined
  const isNext = read.isPlaceholderData
  const name = isNext ? (path.split('/').at(-1) ?? path) : (file?.name ?? path.split('/').at(-1) ?? path)
  const go = (to: { readonly file?: string; readonly diff?: string | undefined }) => void navigate({ to: '.', search: (before) => ({ ...before, ...to }) })
  const toggle = () => {
    localStorage.setItem(treeKept, isTreeOpen ? '' : 'open')
    setTreeOpen(!isTreeOpen)
  }
  const isTreeShown = !isDiff && (isFolder || isTreeOpen)
  return (
    <Preview
      icon={isFolder || isDiff ? <Folder /> : <FileText />}
      title={isDiff ? (file.root.split('/').at(-1) ?? file.root) : name}
      detail={file === undefined ? path : isDiff ? `on ${file.machine}` : <>{file.place} on {file.machine}, changed <Age at={file.changedAt} /></>}
      tools={
        file !== undefined && (
          <>
            <ToggleGroup aria-label="Show" value={[isDiff ? 'diff' : 'files']} onValueChange={([next]) => next !== undefined && go({ diff: next === 'diff' ? 'newest' : undefined })}>
              <ToggleGroupItem value="files">Files</ToggleGroupItem>
              <ToggleGroupItem value="diff">Diff</ToggleGroupItem>
            </ToggleGroup>
            {!isDiff && !isFolder && (
              <Button variant="ghost-muted" size="icon-sm" onClick={toggle} aria-pressed={isTreeOpen} aria-label={isTreeOpen ? 'Hide file explorer' : 'Show file explorer'} title={isTreeOpen ? 'Hide file explorer' : 'Show file explorer'}>
                <FolderTree />
              </Button>
            )}
          </>
        )
      }
    >
      {read.isPending && <Loading rows={8} className="px-5 py-6 md:px-8" />}
      {read.isError && <p className="px-5 py-6 text-[13px] text-destructive md:px-8">{read.error.message}</p>}
      {isDiff && <DiffView key={`${file.path} ${file.on}`} on={file.on} root={file.root} inside={file.inside} shown={diff} onShow={(next) => go({ diff: next })} />}
      {file !== undefined && !isDiff && (
        <div className="flex h-full">
          {isTreeShown && (
            <aside aria-label="File explorer" className={isFolder ? 'flex min-w-0 flex-1 flex-col p-2' : 'flex min-w-0 flex-1 flex-col p-2 @2xl:w-64 @2xl:flex-none @4xl:w-80 @2xl:border-r @2xl:border-border'}>
              {tree.isPending && <Loading rows={8} className="px-3 py-3" />}
              {tree.isError && <p className="px-3 py-3 text-[13px] text-destructive">{tree.error.message}</p>}
              {tree.data !== undefined && (
                <FileTree
                  key={`${file.on} ${file.root}`}
                  files={tree.data.files}
                  at={isFolder && file.inside !== '' ? `${file.inside}/` : file.inside}
                  isOpen={false}
                  label="Files"
                  onPick={(picked) => {
                    go({ file: `${file.root}/${picked}` })
                    if (isFolder || matchMedia('(min-width: 1024px)').matches) setTreeOpen(matchMedia('(min-width: 1024px)').matches)
                    else setTreeOpen(false)
                  }}
                />
              )}
            </aside>
          )}
          {!isFolder && <div key={file.path} className={isTreeShown ? '@container hidden min-w-0 flex-1 overflow-y-auto @2xl:block' : '@container min-w-0 flex-1 overflow-y-auto'}>{isNext ? <Loading rows={8} className="px-5 py-6 md:px-8" /> : <Content file={file} from={from} line={line} />}</div>}
        </div>
      )}
    </Preview>
  )
}
