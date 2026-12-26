import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { CaseSensitive, ChevronRight, Ellipsis, FileText, MessageSquare, WholeWord, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { channelLabel } from '../../shared/direct.js'
import type { HeldLine } from '../../shared/held-lines.js'
import { useNames } from '../lib/names.js'
import { queries } from '../lib/query.js'
import { paneField, setPane, usePane } from '../lib/search-pane.js'
import { titleOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { AgentTile } from './agent-look.js'
import { Loading } from './loading.js'
import { usePicked } from './pane-choices.js'
import { Age } from './time.js'
import { Button } from './ui/button.js'
import { InputGroup, InputGroupInput } from './ui/input-group.js'
import { Toggle } from './ui/toggle.js'

const leastLetters = 2

const some = 6

const step = 40

const kinds = [
  ['all', 'All'],
  ['files', 'Files'],
  ['posts', 'Posts'],
] as const

const countOf = (list: { readonly count: number; readonly isCut: boolean }) => `${list.count.toLocaleString('en')}${list.isCut ? '+' : ''}`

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

type Row = { readonly id: string; readonly open: () => unknown }

/** A file or a thread with its matching lines under it. */
function Group({ icon, title, detail, count, isPicked, id, onOpen, children }: { readonly icon: ReactNode; readonly title: string; readonly detail: ReactNode; readonly count: number; readonly isPicked: boolean; readonly id: string; readonly onOpen: (() => void) | undefined; readonly children: ReactNode }) {
  const [isFolded, setFolded] = useState(false)
  return (
    <div>
      <button type="button" data-row={id} aria-expanded={count > 0 ? !isFolded : undefined} title={title} onClick={() => (onOpen === undefined ? setFolded(!isFolded) : onOpen())} className={cn('flex w-full min-w-0 items-center gap-1.5 rounded-control px-1.5 py-1 text-left hover:bg-accent pointer-coarse:min-h-11', isPicked && 'bg-accent')}>
        <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground/70 transition-transform', !isFolded && 'rotate-90', count === 0 && 'invisible')} />
        <span className="shrink-0 text-muted-foreground [&>svg]:size-3.5">{icon}</span>
        <span className="max-w-[70%] shrink-0 truncate text-[13px] font-medium text-foreground">{title}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground/80">{detail}</span>
        {count > 0 && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{count}</span>}
      </button>
      {!isFolded && children}
    </div>
  )
}

function Line({ id, isPicked, tile, onOpen, children }: { readonly id: string; readonly isPicked: boolean; readonly tile?: ReactNode; readonly onOpen: () => void; readonly children: ReactNode }) {
  return (
    <button type="button" data-row={id} onClick={onOpen} className={cn('flex w-full min-w-0 items-center gap-1.5 rounded-control py-0.5 pr-1.5 pl-6.5 text-left text-xs leading-5 text-muted-foreground hover:bg-accent pointer-coarse:min-h-11', isPicked && 'bg-accent')}>
      {tile}
      <span className="min-w-0 flex-1 truncate whitespace-pre">{children}</span>
    </button>
  )
}

const Heading = ({ children }: { readonly children: ReactNode }) => <h2 className="sticky top-0 z-10 bg-sidebar px-1.5 pt-2 pb-1 text-xs font-medium text-muted-foreground/80">{children}</h2>

/** What a typo was taken for, where nothing holds the word as typed. */
const Near = ({ words }: { readonly words: readonly string[] }) => (words.length === 0 ? null : <p className="px-1.5 pb-1 text-xs text-muted-foreground">Close to it: {words.slice(0, 4).join(', ')}</p>)

/** VS Code's search, in the place of the sidebar's list: one field, every file and post that holds the words, and their lines. */
export function SearchPane({ onNavigate }: { readonly onNavigate: () => void }) {
  const pane = usePane()
  const { first } = usePicked()
  const navigate = useNavigate()
  const names = useNames()
  const text = pane.text.trim()
  const asked = { ...pane, text }
  const place = JSON.stringify([text, pane.isCase, pane.isWord, pane.within, pane.without, pane.kind])
  const [most, setMost] = useState({ place, count: step })
  const count = most.place === place ? most.count : step
  const isLong = text.length >= leastLetters
  const size = pane.kind === 'all' ? some : count
  const inFiles = useQuery({ ...queries.everything({ ...asked, kind: 'files', most: size }), enabled: isLong && pane.kind !== 'posts', placeholderData: keepPreviousData })
  const inPosts = useQuery({ ...queries.everything({ ...asked, kind: 'posts', most: size }), enabled: isLong && pane.kind !== 'files', placeholderData: keepPreviousData })
  const files = isLong && pane.kind !== 'posts' ? (inFiles.data?.files ?? null) : null
  const posts = isLong && pane.kind !== 'files' ? (inPosts.data?.posts ?? null) : null
  const reads = [...(pane.kind === 'posts' ? [] : [inFiles]), ...(pane.kind === 'files' ? [] : [inPosts])]
  const isOld = reads.some((read) => read.isPlaceholderData)
  const isPending = isLong && reads.some((read) => read.isPending)
  const problem = reads.find((read) => read.isError)?.error
  const [picked, setPicked] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const at = useRouterState({ select: ({ location }) => location.search as { readonly file?: string; readonly line?: number; readonly thread?: string; readonly at?: string } })
  useEffect(() => {
    list.current?.scrollTo({ top: 0 })
    setPicked('')
  }, [place])
  const openFile = (path: string, line: number | undefined) => void navigate({ to: '.', search: (before) => ({ ...before, file: path, line, from: undefined, diff: undefined, version: undefined }) })
  const openPost = (channel: string, thread: string, post: string) => void navigate({ to: '/board', search: { channel, thread, ...(post === thread ? {} : { at: post }) } })
  const fileRows: Row[] = [
    ...(files?.groups ?? []).flatMap(({ path, lines }) => (lines.length === 0 ? [{ id: path, open: () => openFile(path, undefined) }] : lines.map(({ line }) => ({ id: `${path}:${line}`, open: () => openFile(path, line) })))),
  ]
  const postRows: Row[] = [
    ...(posts?.groups ?? []).flatMap(({ channel, thread, posts }) => posts.map(({ post }) => ({ id: post, open: () => openPost(channel, thread, post) }))),
  ]
  const rows = first === 'files' ? [...fileRows, ...postRows] : [...postRows, ...fileRows]
  const open = (row: Row) => {
    setPicked(row.id)
    row.open()
    onNavigate()
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => document.getElementById(paneField)?.focus(), 0)
  }
  const openRow = (id: string) => {
    const row = rows.find((each) => each.id === id)
    if (row !== undefined) open(row)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const index = rows.findIndex(({ id }) => id === picked)
    const to = event.key === 'ArrowDown' ? index + 1 : event.key === 'ArrowUp' ? index - 1 : undefined
    if (to !== undefined) {
      const next = rows[Math.min(Math.max(to, 0), rows.length - 1)]
      if (next !== undefined) {
        setPicked(next.id)
        list.current?.querySelector(`[data-row="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: 'nearest' })
      }
    } else if (event.key === 'Enter') {
      const row = rows[Math.max(index, 0)]
      if (row !== undefined) open(row)
    } else if (event.key === 'Escape') {
      if (pane.text === '') setPane({ isOpen: false })
      else setPane({ text: '' })
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  const isNothing = isLong && !isOld && !isPending && problem === undefined && rows.length === 0
  const more = (list: { readonly count: number; readonly isCut: boolean; readonly groups: readonly unknown[] }, kind: 'files' | 'posts') =>
    pane.kind === 'all' ? (
      list.groups.length >= some && (
        <button type="button" onClick={() => setPane({ kind })} className="px-1.5 py-1 pl-6.5 text-xs font-medium text-primary hover:underline pointer-coarse:min-h-11">
          Show all {countOf(list)}
        </button>
      )
    ) : null
  const onScroll = () => {
    const element = list.current
    const shown = (pane.kind === 'files' ? files : posts)?.groups.length ?? 0
    if (pane.kind === 'all' || element === null || isOld || shown < count) return
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 600) setMost({ place, count: count + step })
  }
  const fileList = files !== null && files.groups.length > 0 && (
          <section key="files">
            <Heading>{countOf(files)} {files.count === 1 ? 'file' : 'files'}</Heading>
            <Near words={files.near} />
            {files.groups.map(({ path, name, folder, lines, more }) => (
              <Group key={path} id={path} icon={<FileText />} title={name} detail={folder} count={lines.length + more} isPicked={picked === path || (lines.length === 0 && at.file === path)} onOpen={lines.length === 0 ? () => openRow(path) : undefined}>
                {lines.map((held) => (
                  <Line key={held.line} id={`${path}:${held.line}`} isPicked={picked === `${path}:${held.line}`} onOpen={() => openRow(`${path}:${held.line}`)}>
                    <Marked held={held} />
                  </Line>
                ))}
              </Group>
            ))}
            {more(files, 'files')}
          </section>
        )
  const postList = posts !== null && posts.groups.length > 0 && (
          <section key="posts">
            <Heading>{countOf(posts)} {posts.count === 1 ? 'post' : 'posts'}</Heading>
            <Near words={posts.near} />
            {posts.groups.map(({ thread, title, channel, at: when, posts: held }) => (
              <Group key={thread} id={`thread:${thread}`} icon={<MessageSquare />} title={titleOf(title, names)} detail={<>{channelLabel(channel)} · <Age at={when} /></>} count={held.length} isPicked={false} onOpen={undefined}>
                {held.map(({ post, author, held: line }) => (
                  <Line key={post} id={post} isPicked={picked === post} tile={<AgentTile id={author.replace(/^person\+/, '')} size="row" />} onOpen={() => openRow(post)}>
                    <Marked held={line} />
                  </Line>
                ))}
              </Group>
            ))}
            {more(posts, 'posts')}
          </section>
        )
  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={(event) => event.key === 'Escape' && event.target !== document.getElementById(paneField) && document.getElementById(paneField)?.focus()}>
      <div className="flex shrink-0 flex-col gap-1.5 px-2 pb-2">
        <div className="flex items-center justify-between pr-0.5 pl-1.5">
          <span className="text-[13px] font-semibold">Search</span>
          <Button variant="ghost-muted" size="icon-sm" onClick={() => setPane({ isOpen: false })} aria-label="Close search" title="Close search (Esc)">
            <X />
          </Button>
        </div>
        <InputGroup className="h-8 pr-1">
          <InputGroupInput id={paneField} autoFocus type="text" role="searchbox" size="sm" spellCheck={false} autoComplete="off" autoCapitalize="off" aria-label="Search posts and files" placeholder="Search posts and files" value={pane.text} onChange={({ target }) => setPane({ text: target.value })} onKeyDown={onKeyDown} />
          <Toggle variant="ghost" size="xs" pressed={pane.isCase} onPressedChange={(isCase) => setPane({ isCase })} aria-label="Match case" title="Match case">
            <CaseSensitive />
          </Toggle>
          <Toggle variant="ghost" size="xs" pressed={pane.isWord} onPressedChange={(isWord) => setPane({ isWord })} aria-label="Match whole word" title="Match whole word">
            <WholeWord />
          </Toggle>
        </InputGroup>
        {pane.isMore && (
          <>
            <InputGroup className="h-8">
              <InputGroupInput type="text" size="sm" spellCheck={false} autoCapitalize="off" aria-label="Search in" placeholder="Search in, such as dent, *.ts" value={pane.within} onChange={({ target }) => setPane({ within: target.value })} />
            </InputGroup>
            <InputGroup className="h-8">
              <InputGroupInput type="text" size="sm" spellCheck={false} autoCapitalize="off" aria-label="Leave out" placeholder="Leave out, such as php-sharp, tests/" value={pane.without} onChange={({ target }) => setPane({ without: target.value })} />
            </InputGroup>
          </>
        )}
        <div className="flex items-center gap-0.5">
          {kinds.map(([kind, label]) => (
            <Toggle key={kind} variant="ghost" size="xs" pressed={pane.kind === kind} onPressedChange={() => setPane({ kind })} className={cn('px-2 text-xs font-normal', pane.kind !== kind && 'text-muted-foreground')}>
              {label}
            </Toggle>
          ))}
          <Toggle variant="ghost" size="xs" className="ml-auto" pressed={pane.isMore} onPressedChange={(isMore) => setPane({ isMore, ...(isMore ? {} : { within: '', without: '' }) })} aria-label="Choose where to search" title="Choose where to search">
            <Ellipsis />
          </Toggle>
        </div>
      </div>
      <div ref={list} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {isPending && rows.length === 0 && <Loading rows={8} className="px-1.5 py-2" />}
        {problem != null && <p className="px-1.5 py-2 text-[13px] text-destructive">{problem.message}</p>}
        {isNothing && <p className="px-1.5 py-2 text-[13px] text-muted-foreground">No post or file holds these words.</p>}
        {(first === 'files' ? [fileList, postList] : [postList, fileList])}
      </div>
    </div>
  )
}
