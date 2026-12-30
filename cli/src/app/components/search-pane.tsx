import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { CaseSensitive, Ellipsis, FileText, MessageSquare, WholeWord } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { nextAt, stepOf } from '../../shared/row-step.js'
import { channelLabel } from '../../shared/direct.js'
import type { HeldLine } from '../../shared/places.js'
import { useNames } from '../lib/names.js'
import { queries } from '../lib/query.js'
import { useOverlay } from '../lib/overlay.js'
import { fileIn, openThreadOver } from '../lib/panes.js'
import { focusField, paneField, setPane, usePane } from '../lib/search-pane.js'
import { titleOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { AgentTile } from './agent-look.js'
import { Loading } from './loading.js'
import { Pane, PaneBar } from './pane.js'
import { Age } from './time.js'
import { InputGroup, InputGroupInput } from './ui/input-group.js'
import { Toggle } from './ui/toggle.js'
import { useFolds } from '../lib/folds.js'
import { Fold } from './fold.js'
import { browserStore, foldKeys } from '../lib/storage.js'

const leastLetters = 2

const mostCounted = 1000

function Marked({ held: { text, places } }: { readonly held: HeldLine }) {
  let end = 0
  return (
    <>
      {places.map(([from, to]) => {
        const before = text.slice(end, from)
        end = to
        return (
          <span key={from}>
            {before}
            <mark className="rounded-[2px] bg-primary/25 text-foreground">{text.slice(from, to)}</mark>
          </span>
        )
      })}
      {text.slice(end)}
    </>
  )
}

/** One of the pane's two lists, as VS Code draws a root. */
function Root({ name, count, near, isOpen, onFold, children }: { readonly name: string; readonly count: string; readonly near: readonly string[]; readonly isOpen: boolean; readonly onFold: () => void; readonly children: ReactNode }) {
  return (
    <section>
      <Fold isOpen={isOpen} onClick={onFold} className="sticky top-0 z-10 flex w-full items-center gap-1.5 bg-background px-1.5 pt-2 pb-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground pointer-coarse:min-h-11">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="shrink-0 tabular-nums">{count}</span>
      </Fold>
      {isOpen && near.length > 0 && <p className="px-1.5 pb-1 text-xs text-muted-foreground">Close to it: {near.slice(0, 4).join(', ')}</p>}
      {isOpen && children}
    </section>
  )
}

/** A file or a thread, with its lines under it. */
function Group({ icon, title, detail, count, children }: { readonly icon: ReactNode; readonly title: string; readonly detail: ReactNode; readonly count: number; readonly children: ReactNode }) {
  const [isOpen, setOpen] = useState(true)
  return (
    <div>
      <Fold isOpen={isOpen} title={title} onClick={() => setOpen(!isOpen)} className="flex w-full min-w-0 items-center gap-1.5 rounded-control px-1.5 py-1 text-left hover:bg-accent pointer-coarse:min-h-11">
        <span className="shrink-0 text-muted-foreground [&>svg]:size-3.5">{icon}</span>
        <span className="max-w-[70%] shrink-0 truncate text-[13px] font-medium text-foreground">{title}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground/80">{detail}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{count}</span>
      </Fold>
      {isOpen && children}
    </div>
  )
}

function Line({ id, isPicked, tile, onOpen, held }: { readonly id: string; readonly isPicked: boolean; readonly tile?: ReactNode; readonly onOpen: () => void; readonly held: HeldLine }) {
  return (
    <button type="button" data-row={id} aria-current={isPicked} onClick={onOpen} className={cn('flex w-full min-w-0 items-center gap-1.5 rounded-control py-0.5 pr-1.5 pl-6.5 text-left text-xs leading-5 text-muted-foreground hover:bg-accent pointer-coarse:min-h-11', isPicked && 'bg-accent text-foreground')}>
      {tile}
      <span className="min-w-0 flex-1 truncate whitespace-pre">
        <Marked held={held} />
      </span>
    </button>
  )
}

/** Asks for the next page once it comes near the screen. */
function More({ onNear }: { readonly onNear: () => void }) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => entry?.isIntersecting === true && onNear(), { rootMargin: '600px' })
    seen.observe(end.current!)
    return () => seen.disconnect()
  }, [onNear])
  return <div ref={end} className="h-px" />
}

/** VS Code's search, in a pane: every file and every post that holds the words, with their lines. */
export function SearchPane() {
  const { text: written, isCase, isWord, within, without, isMore, asks } = usePane()
  const text = written.trim()
  const asked = { text, isCase, isWord, within, without }
  const place = JSON.stringify(asked)
  const isLong = text.length >= leastLetters
  const files = useInfiniteQuery({ ...queries.filePlaces(asked), enabled: isLong, placeholderData: keepPreviousData })
  const posts = useInfiniteQuery({ ...queries.postPlaces(asked), enabled: isLong, placeholderData: keepPreviousData })
  const navigate = useNavigate()
  const names = useNames()
  const [picked, setPicked] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const isFilePreviewOpen = useRouterState({ select: ({ location }) => (location.search as { readonly file?: string }).file !== undefined })
  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
    setPicked('')
  }, [place])
  const close = () => setPane({ isOpen: false })
  const { isOpen, turn } = useFolds(foldKeys.places, { store: browserStore })
  const isOnTop = useOverlay((overlay) => overlay.stack.at(-1)?.name === 'search')
  useEffect(() => {
    if (isOnTop) focusField()
  }, [isOnTop])
  const openFile = (path: string, line: number) => {
    void navigate({ to: '.', search: (before) => ({ ...before, file: path, line, from: undefined, diff: undefined, version: undefined }) })
    setPicked(`${path}:${line}`)
    focusField()
  }
  const openPost = (channel: string, thread: string, post: string) => {
    openThreadOver()
    void navigate({ to: '/board', search: (before) => ({ ...fileIn(before), channel, thread, ...(post === thread ? {} : { at: post }) }) })
    setPicked(post)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return
    const rows = [...(list.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])]
    const at = rows.findIndex((row) => row.dataset['row'] === picked)
    const step = stepOf(event)
    if (step !== 0) {
      const next = rows[nextAt(rows.length, at, step)]
      if (next !== undefined) {
        setPicked(next.dataset['row']!)
        next.scrollIntoView({ block: 'nearest' })
      }
    } else if (event.key === 'Enter') rows[Math.max(at, 0)]?.click()
    else if (event.key === 'Escape' && !isFilePreviewOpen) setPane(written === '' ? { isOpen: false } : { text: '' })
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  const reads = [files, posts]
  const problem = reads.find(({ isError }) => isError)?.error
  const fileGroups = isLong ? (files.data?.pages.flatMap(({ groups }) => groups) ?? []) : []
  const postGroups = isLong ? (posts.data?.pages.flatMap(({ groups }) => groups) ?? []) : []
  const fileCount = files.hasNextPage ? (files.data?.pages[0]?.count ?? 0) : fileGroups.length
  const postCount = postGroups.reduce((sum, { posts }) => sum + posts.length, 0)
  const isPending = isLong && reads.some((read) => read.isPending)
  const isNothing = isLong && problem == null && reads.every((read) => read.isSuccess && !read.isPlaceholderData) && fileGroups.length === 0 && postGroups.length === 0
  return (
    <Pane name="search" raisedBy={String(asks)} onClose={close}>
      <PaneBar title="Search" onClose={close}>
        <Toggle variant="ghost" size="xs" pressed={isMore} onPressedChange={(isMore) => setPane({ isMore, ...(isMore ? {} : { within: '', without: '' }) })} aria-label="Toggle search details" title="Files to include and exclude">
          <Ellipsis />
        </Toggle>
      </PaneBar>
      <div className="flex shrink-0 flex-col gap-1.5 px-3 pt-3 pb-2">
        <InputGroup className="h-8 pr-1">
          <InputGroupInput id={paneField} autoFocus type="text" role="searchbox" size="sm" spellCheck={false} autoComplete="off" autoCapitalize="off" aria-label="Search posts and files" placeholder="Search" value={written} onChange={({ target }) => setPane({ text: target.value })} onKeyDown={onKeyDown} />
          <Toggle variant="ghost" size="xs" pressed={isCase} onPressedChange={(isCase) => setPane({ isCase })} aria-label="Match case" title="Match case">
            <CaseSensitive />
          </Toggle>
          <Toggle variant="ghost" size="xs" pressed={isWord} onPressedChange={(isWord) => setPane({ isWord })} aria-label="Match whole word" title="Match whole word">
            <WholeWord />
          </Toggle>
        </InputGroup>
        {isMore &&
          (
            [
              ['within', 'files to include', within],
              ['without', 'files to exclude', without],
            ] as const
          ).map(([field, label, value]) => (
            <InputGroup key={field} className="h-8">
              <InputGroupInput type="text" size="sm" spellCheck={false} autoComplete="off" autoCapitalize="off" aria-label={label} placeholder={`${label}, such as dent, *.ts`} value={value} onChange={({ target }) => setPane({ [field]: target.value })} />
            </InputGroup>
          ))}
      </div>
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {isPending && fileGroups.length === 0 && postGroups.length === 0 && <Loading rows={8} className="px-1.5 py-2" />}
        {problem != null && <p className="px-1.5 py-2 text-[13px] text-destructive">{problem.message}</p>}
        {isNothing && <p className="px-1.5 py-2 text-[13px] text-muted-foreground">No results found</p>}
        {fileGroups.length > 0 && (
          <Root name={`Files on ${files.data?.pages[0]?.machine ?? ''}`} count={`${fileCount.toLocaleString('en')}${fileCount >= mostCounted ? '+' : ''}`} near={files.data?.pages[0]?.near ?? []} isOpen={isOpen('files')} onFold={() => turn('files', !isOpen('files'))}>
            {fileGroups.map(({ path, name, folder, lines, more }) => (
              <Group key={path} icon={<FileText />} title={name} detail={folder} count={lines.length + more}>
                {lines.map((held) => (
                  <Line key={held.line} id={`${path}:${held.line}`} isPicked={picked === `${path}:${held.line}`} held={held} onOpen={() => openFile(path, held.line)} />
                ))}
              </Group>
            ))}
            {files.hasNextPage && !files.isFetching && <More onNear={files.fetchNextPage} />}
          </Root>
        )}
        {(postGroups.length > 0 || (fileGroups.length > 0 && posts.isPending)) && (
          <Root name="Posts" count={posts.isPending ? '' : `${postCount.toLocaleString('en')}${posts.hasNextPage ? '+' : ''}`} near={posts.data?.pages[0]?.near ?? []} isOpen={isOpen('posts')} onFold={() => turn('posts', !isOpen('posts'))}>
            {posts.isPending && <Loading rows={4} className="px-1.5 py-2" />}
            {postGroups.map(({ thread, title, channel, at, posts }) => (
              <Group key={thread} icon={<MessageSquare />} title={titleOf(title, names)} detail={<>{channelLabel(channel)} · <Age at={at} /></>} count={posts.length}>
                {posts.map(({ post, author, held }) => (
                  <Line key={post} id={post} isPicked={picked === post} tile={<AgentTile id={author.replace(/^person\+/, '')} size="row" />} held={held} onOpen={() => openPost(channel, thread, post)} />
                ))}
              </Group>
            ))}
            {posts.hasNextPage && !posts.isFetching && <More onNear={posts.fetchNextPage} />}
          </Root>
        )}
      </div>
    </Pane>
  )
}
