import { parsePatchFiles, type FileDiffMetadata } from '@pierre/diffs'
import { FileDiff } from '@pierre/diffs/react'
import type { GitStatus } from '@pierre/trees'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { queries } from '../lib/query.js'
import { FileTree } from './file-tree.js'
import { Loading } from './loading.js'
import { diffOptions } from './rich.js'
import { Age } from './time.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, MenuItemDetail, MenuItemLabel } from './ui/menu.js'
import { Button } from './ui/button.js'

const uncommitted = 'uncommitted'

const statusOf = ({ type }: FileDiffMetadata): GitStatus => (type === 'new' ? 'added' : type === 'deleted' ? 'deleted' : type.startsWith('rename') ? 'renamed' : 'modified')

const line = 'px-5 py-6 text-[13px] md:px-8'

const counted = (count: number) => `${count} ${count === 1 ? 'file' : 'files'}`

/** What changed in a checkout: its uncommitted files, or one of its newest commits. */
export function DiffView({ on, root, shown, onShow }: { readonly on: string; readonly root: string; readonly shown: string; readonly onShow: (next: string) => void }) {
  const changes = useQuery(queries.changes(on, root))
  const { uncommitted: loose = 0, commits = [] } = changes.data ?? {}
  // Opened without a choice, it shows what changed last.
  const which = shown === 'newest' ? (changes.data === undefined ? undefined : loose > 0 ? uncommitted : commits[0]?.hash) : shown
  const commit = commits.find(({ hash }) => hash === which)
  const diff = useQuery({ ...queries.diff(on, root, which === uncommitted ? undefined : which), enabled: which !== undefined })
  const files = useMemo(() => (diff.data === undefined || diff.data.patch === '' ? [] : parsePatchFiles(diff.data.patch).flatMap((patch) => patch.files)), [diff.data])
  const [at, setAt] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const problem = changes.error ?? diff.error
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5 text-[13px]">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="min-w-0 shrink" />}>
            <span className="truncate">{which === uncommitted ? 'Uncommitted' : (commit?.title ?? which?.slice(0, 7) ?? 'Diff')}</span>
            <ChevronDown className="size-3.5 shrink-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-96 w-96">
            <DropdownMenuItem onClick={() => onShow(uncommitted)}>
              <MenuItemLabel>Uncommitted</MenuItemLabel>
              <MenuItemDetail>{counted(loose)}</MenuItemDetail>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Commits</DropdownMenuLabel>
              {commits.map(({ hash, title, at: time }) => (
                <DropdownMenuItem key={hash} onClick={() => onShow(hash)}>
                  <MenuItemLabel>{title}</MenuItemLabel>
                  <MenuItemDetail><Age at={time} /></MenuItemDetail>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {commit !== undefined && <span className="shrink-0 text-xs text-muted-foreground">{commit.author}, <Age at={commit.at} /></span>}
      </div>
      {problem !== null && <p className={`${line} text-destructive`}>{problem.message}</p>}
      {problem === null && (diff.isPending ? <Loading rows={8} className="px-5 py-6 md:px-8" /> : files.length === 0 && diff.data?.leftOut.length === 0 && <p className={`${line} text-muted-foreground`}>Nothing changed.</p>)}
      {files.length > 0 && (
        <div className="flex min-h-0 flex-1">
          <div ref={list} className="min-w-0 flex-1 space-y-3 overflow-y-auto p-3">
            {files.map((file) => (
              <div key={file.name} data-file={file.name} className="fence overflow-hidden rounded-lg border border-border bg-card [contain-intrinsic-size:auto_300px] [content-visibility:auto]">
                <FileDiff fileDiff={file} options={{ ...diffOptions, disableLineNumbers: false }} disableWorkerPool />
              </div>
            ))}
            {diff.data !== undefined && diff.data.leftOut.length > 0 && <p className="px-2 text-[13px] text-muted-foreground">Too large to show: {diff.data.leftOut.slice(0, 10).join(', ')}{diff.data.leftOut.length > 10 && ` and ${diff.data.leftOut.length - 10} more`}</p>}
          </div>
          <aside aria-label="Changed files" className="hidden w-64 shrink-0 @4xl:w-80 flex-col border-l border-border p-2 @2xl:flex">
            <FileTree
              key={which}
              files={files.map(({ name }) => name)}
              status={files.map((file) => ({ path: file.name, status: statusOf(file) }))}
              at={at}
              isOpen
              label="Changed files"
              onPick={(path) => {
                setAt(path)
                list.current?.querySelector(`[data-file="${CSS.escape(path)}"]`)?.scrollIntoView({ block: 'start' })
              }}
            />
          </aside>
        </div>
      )}
    </div>
  )
}
