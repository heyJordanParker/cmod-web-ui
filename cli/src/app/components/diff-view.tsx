import { parsePatchFiles, type FileDiffMetadata } from '@pierre/diffs'
import { FileDiff } from '@pierre/diffs/react'
import type { GitStatus } from '@pierre/trees'
import { useQuery } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Columns2, Pilcrow, Rows3 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Commit } from '../../shared/files.js'
import { queries } from '../lib/query.js'
import { FileTree } from './file-tree.js'
import { Loading } from './loading.js'
import { diffOptions } from './rich.js'
import { Age } from './time.js'
import { Button } from './ui/button.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from './ui/menu.js'
import { Toggle } from './ui/toggle.js'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js'

type Shown = { readonly key: string; readonly file: FileDiffMetadata }

const statusOf = ({ type }: FileDiffMetadata): GitStatus => (type === 'new' ? 'added' : type === 'deleted' ? 'deleted' : type.startsWith('rename') ? 'renamed' : 'modified')

const line = 'px-5 py-6 text-[13px] md:px-8'

const layoutKept = 'diff-layout'

const isIn = (name: string, inside: string) => inside === '' || name === inside || name.startsWith(`${inside}/`)

function CommitLine({ commit, repository }: { readonly commit: Commit; readonly repository: string | null | undefined }) {
  const short = commit.hash.slice(0, 7)
  return (
    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
      {repository === null || repository === undefined ? <span className="font-mono">{short}</span> : <a className="font-mono underline underline-offset-4 hover:text-foreground" href={`https://github.com/${repository}/commit/${commit.hash}`} target="_blank" rel="noopener noreferrer">{short}</a>}
      <Age at={commit.at} />
    </span>
  )
}

/** What changed in a checkout: the thread's commits, its branch, what is uncommitted, or one commit. `inside` is the file or folder a person came from. */
export function DiffView({ on, root, inside, shown, onShow }: { readonly on: string; readonly root: string; readonly inside: string; readonly shown: string; readonly onShow: (next: string) => void }) {
  const { thread } = useSearch({ strict: false }) as { readonly thread?: string }
  const opened = useQuery({ ...queries.thread(thread ?? ''), enabled: thread !== undefined })
  const asked = thread === undefined || opened.data === undefined ? undefined : { id: thread, since: opened.data.message.createdAt }
  const isAsking = thread === undefined || opened.data !== undefined || opened.isError
  const changes = useQuery({ ...queries.changes(on, root, inside, asked), enabled: isAsking })
  const { thread: ofThread = [], commits = [], base = null, isUncommitted = false, repository = null } = changes.data ?? {}
  // Opened without a choice, it shows what this thread changed, or else the newest change of the open file.
  const which = shown !== 'newest' ? shown : changes.data === undefined ? undefined : ofThread.length > 0 ? 'thread' : isUncommitted ? 'uncommitted' : (commits[0]?.hash ?? 'uncommitted')
  const [isEverySpace, setEverySpace] = useState(false)
  const [layout, setLayout] = useState<'split' | 'unified'>(() => (localStorage.getItem(layoutKept) === 'split' ? 'split' : 'unified'))
  const diff = useQuery({ ...queries.diff(on, root, which ?? '', asked, isEverySpace), enabled: which !== undefined && isAsking })
  const parts = useMemo(() => (diff.data?.parts ?? []).map(({ commit, patch }, index) => ({ commit, files: patch === '' ? [] : parsePatchFiles(patch).flatMap((each) => each.files).map((file): Shown => ({ key: `${index} ${file.name}`, file })) })), [diff.data])
  const all = useMemo(() => parts.flatMap(({ files }) => files), [parts])
  const names = useMemo(() => [...new Map(all.toReversed().map(({ file }) => [file.name, statusOf(file)]))], [all])
  // Uncommitted files belong to every agent in the folder, so only those a person came from start open.
  const isMixed = which === 'uncommitted' || which === 'branch'
  const [turned, setTurned] = useState<ReadonlyMap<string, boolean>>(new Map())
  const isFolded = ({ key, file }: Shown) => turned.get(key) ?? (isMixed && !(inside !== '' && isIn(file.name, inside)))
  const isAllFolded = all.length > 0 && all.every(isFolded)
  const [at, setAt] = useState('')
  const [isCommitsOpen, setCommitsOpen] = useState(false)
  const commitsOf = inside === '' ? 'Commits' : `Commits of ${inside.split('/').at(-1)}`
  const list = useRef<HTMLDivElement>(null)
  const goTo = (name: string) => list.current?.querySelector(`[data-file="${CSS.escape(name)}"]`)?.scrollIntoView({ block: 'start' })
  useEffect(() => {
    setTurned(new Map())
    const first = inside === '' ? undefined : all.find(({ file }) => isIn(file.name, inside))?.file.name
    setAt(first ?? '')
    if (first !== undefined && first !== all[0]?.file.name) requestAnimationFrame(() => goTo(first))
  }, [all, inside])
  const only = parts.length === 1 ? parts[0]?.commit : undefined
  const label = which === 'thread' ? 'This thread' : which === 'branch' ? 'Changes' : which === 'uncommitted' ? 'Uncommitted' : (only?.title ?? commits.find(({ hash }) => hash === which)?.title ?? which?.slice(0, 7) ?? 'Diff')
  const problem = changes.error ?? diff.error
  const isEmpty = diff.data !== undefined && all.length === 0 && diff.data.leftOut.length === 0
  const card = (each: Shown): ReactNode => {
    const folded = isFolded(each)
    return (
      <div key={each.key} data-file={each.file.name} className={`fence overflow-hidden rounded-lg border border-border bg-card ${folded ? '' : '[contain-intrinsic-size:auto_300px] [content-visibility:auto]'}`}>
        <FileDiff
          fileDiff={each.file}
          options={{ ...diffOptions, disableLineNumbers: false, diffStyle: layout, collapsed: folded }}
          renderHeaderPrefix={() => (
            <Button size="icon-micro" variant="ghost" aria-expanded={!folded} aria-label={`${folded ? 'Expand' : 'Collapse'} ${each.file.name}`} onClick={() => setTurned(new Map(turned).set(each.key, !folded))}>
              {folded ? <ChevronRight className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
            </Button>
          )}
          disableWorkerPool
        />
      </div>
    )
  }
  const foldAll = isAllFolded ? 'Expand all files' : 'Collapse all files'
  const spaces = isEverySpace ? 'Hide whitespace changes' : 'Show whitespace changes'
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5 text-[13px]">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="secondary" size="xs" className="min-w-0 shrink" />} aria-label={`Diff scope: ${label}`}>
            <span className="truncate">{label}</span>
            <ChevronDown className="size-3.5 shrink-0 opacity-70" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={which ?? ''} onValueChange={onShow}>
              {ofThread.length > 0 && <DropdownMenuRadioItem value="thread" closeOnClick>This thread</DropdownMenuRadioItem>}
              {base !== null && <DropdownMenuRadioItem value="branch" closeOnClick>Changes</DropdownMenuRadioItem>}
              <DropdownMenuRadioItem value="uncommitted" closeOnClick>Uncommitted</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSub open={isCommitsOpen} onOpenChange={setCommitsOpen}>
              <DropdownMenuSubTrigger>{commitsOf}</DropdownMenuSubTrigger>
              <DropdownMenuSubContent title={commitsOf} onBack={() => setCommitsOpen(false)} className="max-h-80 w-96 max-w-[calc(100vw-2rem)]">
                <DropdownMenuRadioGroup value={which ?? ''} onValueChange={onShow}>
                  {commits.map(({ hash, title, at: time }) => (
                    <DropdownMenuRadioItem key={hash} value={hash} closeOnClick>
                      <span className="flex items-center gap-3">
                        <span className="min-w-0 flex-1 truncate">{title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground"><Age at={time} /></span>
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
        {only !== undefined && only !== null && <CommitLine commit={only} repository={repository} />}
        {which === 'branch' && base !== null && <span className="min-w-0 truncate text-xs text-muted-foreground">vs {base}</span>}
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button variant="ghost-muted" size="icon-xs" aria-label={foldAll} title={foldAll} onClick={() => setTurned(new Map(all.map(({ key }) => [key, !isAllFolded])))}>
            {isAllFolded ? <ChevronsUpDown /> : <ChevronsDownUp />}
          </Button>
          <ToggleGroup aria-label="Diff layout" className="hidden @2xl:flex" value={[layout]} onValueChange={([next]) => (next === 'split' || next === 'unified') && (localStorage.setItem(layoutKept, next), setLayout(next))}>
            <ToggleGroupItem value="unified" aria-label="Stacked diff view" title="Stacked diff view"><Rows3 /></ToggleGroupItem>
            <ToggleGroupItem value="split" aria-label="Split diff view" title="Split diff view"><Columns2 /></ToggleGroupItem>
          </ToggleGroup>
          <Toggle size="xs" variant="ghost" pressed={isEverySpace} onPressedChange={setEverySpace} aria-label={spaces} title={spaces}><Pilcrow /></Toggle>
        </div>
      </div>
      {problem !== null && <p className={`${line} text-destructive`}>{problem.message}</p>}
      {problem === null && (diff.isPending ? <Loading rows={8} className="px-5 py-6 md:px-8" /> : isEmpty && <p className={`${line} text-muted-foreground`}>Nothing changed.</p>)}
      {diff.data !== undefined && !isEmpty && (
        <div className="flex min-h-0 flex-1">
          <div ref={list} className="min-w-0 flex-1 space-y-3 overflow-y-auto p-3">
            {parts.map(({ commit, files }, index) => (
              <div key={commit?.hash ?? index} className="space-y-3">
                {commit !== null && parts.length > 1 && (
                  <div className="flex items-baseline gap-3 px-1 pt-2">
                    <h3 className="min-w-0 text-[13px] font-semibold">{commit.title}</h3>
                    <CommitLine commit={commit} repository={repository} />
                  </div>
                )}
                {files.map(card)}
              </div>
            ))}
            {diff.data.leftOut.length > 0 && <p className="px-2 text-[13px] text-muted-foreground">Too large to show: {diff.data.leftOut.slice(0, 10).join(', ')}{diff.data.leftOut.length > 10 && ` and ${diff.data.leftOut.length - 10} more`}</p>}
          </div>
          <aside aria-label="Changed files" className="hidden w-64 shrink-0 flex-col border-l border-border p-2 @2xl:flex @4xl:w-80">
            <FileTree
              key={`${which} ${names.length}`}
              files={names.map(([name]) => name)}
              status={names.map(([path, status]) => ({ path, status }))}
              at={at}
              isOpen
              label="Changed files"
              onPick={(path) => {
                setAt(path)
                setTurned((before) => new Map([...before, ...all.filter(({ file }) => file.name === path).map(({ key }) => [key, false] as const)]))
                requestAnimationFrame(() => goTo(path))
              }}
            />
          </aside>
        </div>
      )}
    </div>
  )
}
