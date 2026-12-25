import { MultiFileDiff } from '@pierre/diffs/react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ChevronDown, History } from 'lucide-react'
import { useState } from 'react'
import type { PostVersion } from '../../shared/board.js'
import { versionAt, versionPlace } from '../../shared/links.js'
import { queries } from '../lib/query.js'
import { Age } from './time.js'
import { Markdown } from './markdown.js'
import { Preview } from './file-preview.js'
import { diffOptions } from './rich.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, MenuItemDetail, MenuItemLabel } from './ui/menu.js'
import { Loading } from './loading.js'

const authorOf = ({ author }: PostVersion) => (author.kind === 'person' ? 'Jordan' : author.name)

const line = 'px-5 py-6 text-[13px] md:px-8'

export function EditedMenu({ id }: { readonly id: string }) {
  const [isOpen, setOpen] = useState(false)
  const versions = useQuery({ ...queries.versions(id), enabled: isOpen })
  const navigate = useNavigate()
  const edits = (versions.data?.length ?? 1) - 1
  return (
    <DropdownMenu open={isOpen} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="-mx-1 inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded px-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground data-[popup-open]:bg-accent">
        edited
        <ChevronDown className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{versions.isPending ? <Loading rows={2} /> : versions.isError ? versions.error.message : `Edited ${edits} ${edits === 1 ? 'time' : 'times'}`}</DropdownMenuLabel>
          {(versions.data ?? [])
            .map((version, index) => (
              <DropdownMenuItem key={version.at} onClick={() => void navigate({ to: '.', search: (before) => ({ ...before, version: versionPlace(id, index + 1), file: undefined, from: undefined, diff: undefined }) })}>
                <MenuItemLabel>{authorOf(version)}</MenuItemLabel>
                <MenuItemDetail>{index === edits ? 'now' : <Age at={version.at} />}</MenuItemDetail>
              </DropdownMenuItem>
            ))
            .toReversed()}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function OpenVersion({ place }: { readonly place: string }) {
  const { post, number } = versionAt(place) ?? { post: place, number: 0 }
  const versions = useQuery(queries.versions(post))
  const version = versions.data?.[number - 1]
  const before = versions.data?.[number - 2]
  return (
    <Preview icon={<History />} title={`Version ${number}${versions.data === undefined ? '' : ` of ${versions.data.length}`}`} detail={version === undefined ? '' : <>{authorOf(version)}, <Age at={version.at} /></>} close="Close the version">
      {versions.isPending && <Loading rows={8} className="px-5 py-6 md:px-8" />}
      {versions.isError && <p className={`${line} text-destructive`}>{versions.error.message}</p>}
      {versions.isSuccess && version === undefined && <p className={`${line} text-destructive`}>This post has no version {number}.</p>}
      {version !== undefined && before === undefined && (
        <div className="mx-auto max-w-[784px] px-5 py-6 md:px-8">
          <Markdown text={version.text} />
        </div>
      )}
      {version !== undefined && before !== undefined && (
        <div className="p-4 md:p-5">
          <div className="fence overflow-hidden rounded-lg border border-border bg-card">
            <MultiFileDiff oldFile={{ name: 'post.md', contents: before.text }} newFile={{ name: 'post.md', contents: version.text }} options={{ ...diffOptions, disableFileHeader: true }} disableWorkerPool />
          </div>
        </div>
      )}
    </Preview>
  )
}
