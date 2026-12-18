import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, Outlet, useNavigate, useParams, useRouterState } from '@tanstack/react-router'
import { Bell, Bot, ChevronRight, Ellipsis, Gauge, Hash, ListFilter, Loader2, MessagesSquare, Plus, Search, Settings2, SquarePen } from 'lucide-react'
import { plainReferences } from '../../shared/mentions.js'
import { useMentionables } from './mention.js'
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { rowsOf, type Row } from '../../shared/rows.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/utils.js'
import { connectionState, onConnection } from '../lib/events.js'
import type { Section } from '../../shared/board.js'
import { useFilterThreads } from '../lib/filters.js'
import { allowNotifications, notificationState, useNotifications } from '../lib/notifications.js'
import { keyOf } from '../../shared/project.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { CommandMenu, openCommandMenu } from './command-menu.js'
import { Button } from './ui/button.js'
import { Dialog, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'
import { ChannelNameDialog, ConfirmDialog, useChannelActions } from './channel-actions.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/menu.js'
import { Sidebar as SidebarFrame, SidebarInset, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar } from './ui/sidebar.js'

const collapsedKey = 'cmod-web-ui:collapsed-projects'

export function useVisit() {
  return useMutation({
    mutationFn: ({ id, at }: { readonly id: string; readonly at?: string }) => read(api.sessions[':id'].visit.$post({ param: { id }, json: at === undefined ? {} : { at } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}

function StatusMark({ row }: { readonly row: Row }) {
  if (row.group === 'working') return <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" aria-label="Working" />
  if (row.group === 'needs') return <span className="size-2 shrink-0 rounded-full bg-needs" aria-label="Needs you" />
  if (row.group === 'replied') return <span className="size-2 shrink-0 rounded-full bg-replied" aria-label="Unread reply" />
  return <span className="size-2 shrink-0" />
}

function SessionRow({ row, here, isSelected, showReason, onNavigate }: { readonly row: Row; readonly here: string | undefined; readonly isSelected: boolean; readonly showReason: boolean; readonly onNavigate: () => void }) {
  const machine = row.session.device !== undefined && row.session.device.id !== here ? row.session.device.name : undefined
  const sessions = useMentionables()
  return (
    <Link
      to="/sessions/$id"
      params={{ id: row.session.id }}
      onClick={onNavigate}
      data-session={row.session.id}
      className={cn('group flex flex-col gap-0.5 rounded-control px-2.5 py-1.5 transition-colors hover:bg-accent', isSelected && 'bg-accent')}
    >
      <span className="flex items-center gap-2">
        <span className="flex w-3.5 shrink-0 justify-center">
          <StatusMark row={row} />
        </span>
        <span className={cn('min-w-0 flex-1 truncate', row.isUnread || isSelected ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground', row.isUnread && 'font-medium')}>{plainReferences(row.session.title, sessions) || 'Untitled session'}</span>
        {machine !== undefined && <span className="max-w-20 shrink-0 truncate text-xs text-muted-foreground/70">{machine}</span>}
        <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums">{ago(row.at)}</span>
      </span>
      {showReason && row.reason !== '' && <span className={cn('truncate pl-[22px] text-xs', row.group === 'needs' ? 'text-needs' : 'text-muted-foreground/70')}>{row.reason.split('\n')[0]}</span>}
    </Link>
  )
}

function useCollapsed(): readonly [ReadonlySet<string>, (project: string) => void] {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set(JSON.parse(localStorage.getItem(collapsedKey) ?? '[]') as string[]))
  useEffect(() => localStorage.setItem(collapsedKey, JSON.stringify([...collapsed])), [collapsed])
  const toggle = (project: string) =>
    setCollapsed((before) => {
      const next = new Set(before)
      if (next.has(project)) next.delete(project)
      else next.add(project)
      return next
    })
  return [collapsed, toggle]
}

function PoolMeter({ onNavigate }: { readonly onNavigate: () => void }) {
  const usage = useQuery(queries.usage())
  const pool = usage.data?.reading?.status.pool
  if (pool === undefined)
    return (
      <Link to="/usage" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
        <Gauge className="size-4" />
        <span className="flex-1">Usage</span>
        {usage.data?.problem != null && <span className="text-xs text-warning">Pool unread</span>}
      </Link>
    )
  const ahead = pool.pace
  return (
    <Link to="/usage" onClick={onNavigate} className="flex flex-col gap-1.5 rounded-control px-2.5 py-2 hover:bg-accent" activeProps={{ className: 'bg-accent' }}>
      <span className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">Pool</span>
        <span className="tabular-nums">
          <span className="text-foreground">{Math.round(pool.used * 100)}%</span>
          {ahead !== undefined && Math.abs(ahead) >= 0.01 && <span className={cn('ml-1.5', ahead > 0.25 ? 'text-destructive' : ahead > 0.05 ? 'text-warning' : 'text-muted-foreground/70')}>{`${Math.round(Math.abs(ahead) * 100)}% ${ahead > 0 ? 'over' : 'under'}`}</span>}
        </span>
      </span>
      <span className="relative h-1 overflow-hidden rounded-full bg-border">
        <span className={cn('absolute inset-y-0 left-0 rounded-full', pool.used >= 0.95 ? 'bg-destructive' : 'bg-primary')} style={{ width: `${Math.min(100, pool.used * 100)}%` }} />
        <span className="absolute inset-y-0 w-px bg-foreground/60" style={{ left: `${pool.even * 100}%` }} />
      </span>
    </Link>
  )
}

function Count({ channel }: { readonly channel: string }) {
  const listing = useFilterThreads([{ channels: [channel], labels: [] }])
  return listing.threads.length > 0 ? <span className="text-xs text-muted-foreground/70 tabular-nums">{listing.threads.length}</span> : null
}

const tab = 'flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground'

type Mode = 'agents' | 'board'

const modeKey = 'cmod-web-ui:sidebar-mode'
const lastPageKey = 'cmod-web-ui:last-page'
const modeListeners = new Set<() => void>()
const modeNow = (): Mode => (localStorage.getItem(modeKey) === 'board' ? 'board' : 'agents')
const setMode = (mode: Mode) => {
  localStorage.setItem(modeKey, mode)
  for (const listener of modeListeners) listener()
}
const onMode = (listener: () => void) => {
  modeListeners.add(listener)
  return () => void modeListeners.delete(listener)
}
const lastPages = (): Record<Mode, string> => ({ agents: '/', board: '/board', ...(JSON.parse(localStorage.getItem(lastPageKey) ?? '{}') as Partial<Record<Mode, string>>) })

function useMode(): Mode {
  const mode = useSyncExternalStore(onMode, modeNow)
  const href = useRouterState({ select: (state) => state.location.href })
  useEffect(() => localStorage.setItem(lastPageKey, JSON.stringify({ ...lastPages(), [mode]: href })), [href, mode])
  return mode
}

function ModeSwitch({ mode, onNavigate }: { readonly mode: Mode; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  const go = (to: Mode) => {
    setMode(to)
    void navigate({ href: lastPages()[to] })
    onNavigate()
  }
  return (
    <div role="tablist" className="mb-2 flex gap-0.5 rounded-control bg-accent/60 p-0.5">
      <button type="button" role="tab" aria-selected={mode === 'agents'} onClick={() => go('agents')} className={cn(tab, mode === 'agents' && 'bg-card text-foreground shadow-sm')}>
        <Bot className="size-3.5" /> Agents
      </button>
      <button type="button" role="tab" aria-selected={mode === 'board'} onClick={() => go('board')} className={cn(tab, mode === 'board' && 'bg-card text-foreground shadow-sm')}>
        <MessagesSquare className="size-3.5" /> Board
      </button>
    </div>
  )
}

const blankRule = [{ channels: [], labels: [] }]

const baseSection = 'channels'

function sectionsOf(saved: readonly Section[], names: readonly string[]): Section[] {
  const known = new Set(names)
  const placed = new Set(saved.flatMap((section) => section.channels))
  const base = saved.find((section) => section.id === baseSection) ?? { id: baseSection, name: 'Channels', channels: [] }
  return [
    ...saved.filter((section) => section.id !== baseSection).map((section) => ({ ...section, channels: section.channels.filter((channel) => known.has(channel)) })),
    { ...base, channels: [...base.channels.filter((channel) => known.has(channel)), ...names.filter((channel) => !placed.has(channel))] },
  ]
}

function moved(sections: readonly Section[], channel: string, to: string, before: string | null): Section[] {
  return sections.map((section) => {
    const rest = section.channels.filter((each) => each !== channel)
    if (section.id !== to) return { ...section, channels: rest }
    const at = before === null ? -1 : rest.indexOf(before)
    return { ...section, channels: at === -1 ? [...rest, channel] : [...rest.slice(0, at), channel, ...rest.slice(at)] }
  })
}

function useSidebarSections() {
  const sidebar = useQuery(queries.sidebar())
  const save = useMutation({
    mutationFn: (sections: readonly Section[]) => read(api.board.sidebar.$put({ json: { sections: [...sections] } })),
    onMutate: (sections) => queryClient.setQueryData(queries.sidebar().queryKey, { sections: [...sections] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sidebar'] }),
  })
  return { saved: sidebar.data?.sections ?? [], save: (sections: readonly Section[]) => save.mutate(sections), error: save.error ?? sidebar.error }
}

const foldedKey = 'cmod-web-ui:folded-sections'

function useFolded(): readonly [ReadonlySet<string>, (id: string) => void] {
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set(JSON.parse(localStorage.getItem(foldedKey) ?? '[]') as string[]))
  useEffect(() => localStorage.setItem(foldedKey, JSON.stringify([...folded])), [folded])
  return [folded, (id) => setFolded((before) => (before.has(id) ? new Set([...before].filter((each) => each !== id)) : new Set([...before, id])))]
}

const dragType = 'text/x-cmod-channel'

function ChannelLink({ channel, isDynamic, section, sections, isHere, isUnread, onNavigate, onMove, onDropBefore, onAct }: { readonly channel: string; readonly isDynamic: boolean; readonly section: string; readonly sections: readonly Section[]; readonly isHere: boolean; readonly isUnread: boolean; readonly onNavigate: () => void; readonly onMove: (to: string) => void; readonly onDropBefore: (dragged: string) => void; readonly onAct: (does: 'rename' | 'archive' | 'delete') => void }) {
  const [isOver, setOver] = useState(false)
  return (
    <div
      draggable
      onDragStart={(event) => event.dataTransfer.setData(dragType, channel)}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(dragType)) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false)
        const dragged = event.dataTransfer.getData(dragType)
        if (dragged === '' || dragged === channel) return
        event.preventDefault()
        onDropBefore(dragged)
      }}
      className={cn('group/channel relative flex items-center rounded-control', isOver && 'shadow-[inset_0_2px_0_var(--color-primary)]')}
    >
      <Link to="/board" search={{ channel }} onClick={onNavigate} className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-control px-2.5 py-1 text-muted-foreground hover:bg-accent hover:text-foreground', isHere && 'bg-accent !text-foreground')}>
        {isDynamic ? <ListFilter className="size-3.5 shrink-0 text-muted-foreground/70" /> : <Hash className="size-3.5 shrink-0 text-muted-foreground/70" />}
        <span className={cn('min-w-0 flex-1 truncate', isUnread && 'font-semibold text-foreground')}>{channel}</span>
        {isDynamic && <span className="group-hover/channel:invisible"><Count channel={channel} /></span>}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger render={<button type="button" aria-label={`${channel} options`} className="absolute right-1 rounded p-0.5 text-muted-foreground opacity-0 group-hover/channel:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
          <Ellipsis className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onAct('rename')}>Rename channel</DropdownMenuItem>
          {!isDynamic && <DropdownMenuItem onClick={() => onAct('archive')}>Archive channel</DropdownMenuItem>}
          <DropdownMenuItem variant="destructive" onClick={() => onAct('delete')}>
            Delete channel
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            {sections.map((each) => (
              <DropdownMenuItem key={each.id} disabled={each.id === section} onClick={() => onMove(each.id)}>
                {each.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function SectionName({ title, initial, onDone }: { readonly title: string; readonly initial: string; readonly onDone: (name: string | null) => void }) {
  const [name, setName] = useState(initial)
  return (
    <Dialog open onOpenChange={(open) => !open && onDone(null)}>
      <DialogPopup className="max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() !== '') onDone(name.trim())
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Section name" />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onDone(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={name.trim() === ''}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}

function BoardNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const channels = useQuery(queries.channels())
  useEffect(() => void queryClient.prefetchQuery(queries.threads([], [])), [])
  const [naming, setNaming] = useState<{ readonly id: string | null; readonly name: string } | null>(null)
  const [acting, setActing] = useState<{ readonly does: 'create' | 'rename' | 'delete'; readonly channel: string } | null>(null)
  const actions = useChannelActions()
  const navigate = useNavigate()
  const [folded, fold] = useFolded()
  const { saved, save, error } = useSidebarSections()
  const marks = useQuery(queries.readMarks())
  const unread = new Set((marks.data ?? []).filter((mark) => mark.unread > 0 && mark.snoozed === null).map((mark) => mark.channel))
  const named = (channels.data ?? []).filter((each) => !each.channel.includes(':') && !each.channel.startsWith('#')).toSorted((a, b) => a.channel.localeCompare(b.channel))
  const dynamic = new Set(named.filter((each) => each.rules !== undefined).map((each) => each.channel))
  const sections = sectionsOf(saved, named.map((each) => each.channel))
  const move = (channel: string, to: string, before: string | null) => save(moved(sections, channel, to, before))
  const openChannel = useRouterState({ select: (state) => (state.location.pathname === '/board' ? (state.location.search as { readonly channel?: string }).channel : undefined) })
  const row = (channel: string, section: string) => <ChannelLink key={channel} channel={channel} section={section} sections={sections} isHere={openChannel === channel} isUnread={unread.has(channel)} onNavigate={onNavigate} isDynamic={dynamic.has(channel)} onMove={(to) => move(channel, to, null)} onDropBefore={(dragged) => move(dragged, section, channel)} onAct={(does) => (does === 'archive' ? actions.archive.mutate(channel, { onSuccess: () => openChannel === channel && void navigate({ to: '/board', search: {} }) }) : setActing({ does, channel }))} />
  return (
    <>
      {channels.isPending && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Reading channels…</p>}
      {(error ?? actions.error) !== null && <p className="px-2.5 py-1 text-xs text-destructive">{(error ?? actions.error)?.message}</p>}
      {sections.map((section) => {
        const isFolded = folded.has(section.id)
        const isBase = section.id === baseSection
        return (
          <section
            key={section.id}
            className="group/section mb-3"
            onDragOver={(event) => event.dataTransfer.types.includes(dragType) && event.preventDefault()}
            onDrop={(event) => {
              const dragged = event.dataTransfer.getData(dragType)
              if (dragged !== '' && !event.defaultPrevented) move(dragged, section.id, null)
            }}
          >
            <h2 className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-muted-foreground/70">
              <button type="button" onClick={() => fold(section.id)} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
                <ChevronRight className={cn('size-3.5 shrink-0 transition-transform', !isFolded && 'rotate-90')} />
                <span className="truncate">{section.name}</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<button type="button" aria-label={`${section.name} options`} className="rounded p-0.5 opacity-0 group-hover/section:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
                  {isBase ? <Plus className="size-3.5" /> : <Ellipsis className="size-3.5" />}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setActing({ does: 'create', channel: '' })}>Create a channel</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => (onNavigate(), void navigate({ to: '/board', search: { rules: blankRule } }))}>Create a dynamic channel</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setNaming({ id: null, name: '' })}>Create a section</DropdownMenuItem>
                  {!isBase && <DropdownMenuItem onClick={() => setNaming({ id: section.id, name: section.name })}>Rename section</DropdownMenuItem>}
                  {!isBase && (
                    <DropdownMenuItem variant="destructive" onClick={() => save(sections.filter((each) => each.id !== section.id))}>
                      Delete section
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </h2>
            {!isFolded && section.channels.map((channel) => row(channel, section.id))}
            {!isFolded && section.channels.length === 0 && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Drag a channel here</p>}
          </section>
        )
      })}
      {acting?.does === 'create' && <ChannelNameDialog title="Create a channel" description="Agents and people post threads in it, on every machine." initial="" action="Create" onDone={(path) => (setActing(null), path !== null && actions.create.mutate({ path }, { onSuccess: () => (onNavigate(), void navigate({ to: '/board', search: { channel: path } })) }))} />}
      {acting?.does === 'rename' && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={acting.channel} action="Rename" onDone={(to) => (setActing(null), to !== null && to !== acting.channel && actions.rename.mutate({ path: acting.channel, to }, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: { channel: to } }) }))} />}
      {acting?.does === 'delete' && <ConfirmDialog title={`Delete #${acting.channel}?`} description={dynamic.has(acting.channel) ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setActing(null), isConfirmed && actions.remove.mutate(acting.channel, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: {} }) }))} />}
      {naming !== null && (
        <SectionName
          title={naming.id === null ? 'Create a section' : 'Rename section'}
          initial={naming.name}
          onDone={(name) => {
            if (name !== null) save(naming.id === null ? [{ id: `section-${Date.now().toString(36)}`, name, channels: [] }, ...sections] : sections.map((each) => (each.id === naming.id ? { ...each, name } : each)))
            setNaming(null)
          }}
        />
      )}
    </>
  )
}

function SessionsNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const meta = useQuery(queries.meta())
  const sessions = useQuery(queries.sessions())
  const params = useParams({ strict: false }) as { readonly id?: string }
  const [collapsed, toggle] = useCollapsed()
  const rows = useMemo(() => rowsOf(sessions.data ?? []), [sessions.data])
  const attention = rows.filter((row) => row.group === 'needs')
  const projects = useMemo(() => {
    const byProject = new Map<string, Row[]>()
    for (const row of rows) if (row.group !== 'needs') byProject.set(row.project, [...(byProject.get(row.project) ?? []), row])
    return [...byProject.entries()].map(([project, inProject]) => ({ project, rows: inProject.toSorted((a, b) => b.at.localeCompare(a.at)) })).toSorted((a, b) => (b.rows[0]?.at ?? '').localeCompare(a.rows[0]?.at ?? ''))
  }, [rows])
  const here = meta.data?.device.id
  return (
    <>
      {sessions.isPending && <p className="px-2.5 py-2 text-xs text-muted-foreground/70">Reading sessions…</p>}
      {sessions.isError && <p className="px-2.5 py-2 text-xs text-destructive">{sessions.error.message}</p>}
      {attention.length > 0 && (
        <section className="mb-3">
          <h2 className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-needs">
            Needs you <span className="text-muted-foreground/70">{attention.length}</span>
          </h2>
          {attention.map((row) => (
            <SessionRow key={row.session.id} row={row} here={here} isSelected={row.session.id === params.id} showReason onNavigate={onNavigate} />
          ))}
        </section>
      )}
      {projects.map(({ project, rows: inProject }) => {
        const isCollapsed = collapsed.has(project)
        return (
          <section key={project} className="mb-1">
            <div className="flex items-center rounded-control px-2.5 py-1 text-xs font-medium text-muted-foreground/70">
              <button type="button" aria-label={isCollapsed ? `Show ${project}` : `Hide ${project}`} onClick={() => toggle(project)} className="hover:text-muted-foreground">
                <ChevronRight className={cn('size-3.5 transition-transform', !isCollapsed && 'rotate-90')} />
              </button>
              <ProjectName name={project} rows={inProject} onNavigate={onNavigate} />
              <span className="font-normal">{inProject.length}</span>
            </div>
            {!isCollapsed && inProject.map((row) => <SessionRow key={row.session.id} row={row} here={here} isSelected={row.session.id === params.id} showReason={false} onNavigate={onNavigate} />)}
          </section>
        )
      })}
      {sessions.data !== undefined && rows.length === 0 && <p className="px-2.5 py-2 text-xs text-muted-foreground/70">No session runs on any machine.</p>}
    </>
  )
}

function ProjectName({ name, rows, onNavigate }: { readonly name: string; readonly rows: readonly { readonly session: { readonly repository?: string | undefined } }[]; readonly onNavigate: () => void }) {
  const key = rows.map((row) => keyOf(row.session.repository)).find((each) => each !== undefined)
  const [owner, repo] = key?.split('/') ?? []
  if (owner === undefined || repo === undefined) return <span className="mx-1.5 min-w-0 flex-1 truncate">{name}</span>
  return (
    <Link to="/projects/$owner/$name" params={{ owner, name: repo }} onClick={onNavigate} className="mx-1.5 min-w-0 flex-1 truncate hover:text-foreground">
      {name}
    </Link>
  )
}

function Sidebar() {
  const { setOpenMobile } = useSidebar()
  const onNavigate = () => setOpenMobile(false)
  const meta = useQuery(queries.meta())
  const connection = useSyncExternalStore(onConnection, connectionState)
  const permission = useSyncExternalStore(notificationState.subscribe, notificationState.get)
  const sections = new Set(meta.data?.sections ?? [])
  const chosen = useMode()
  const mode = sections.has('board') ? chosen : 'agents'
  return (
    <nav className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-2 px-3">
        <img src="/icon.svg" alt="" className="size-5" />
        <span className="font-semibold tracking-tight">cmod</span>
        <span className={cn('size-1.5 rounded-full', connection === 'live' ? 'bg-working' : connection === 'lost' ? 'bg-destructive' : 'bg-muted-foreground/70')} title={connection === 'live' ? 'Live' : connection === 'lost' ? 'Reconnecting' : 'Connecting'} />
        <Link to="/" onClick={onNavigate} className="ml-auto rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="New session" title="New session">
          <SquarePen className="size-4" />
        </Link>
      </div>
      <div className="px-2 pb-2">
        <button type="button" onClick={openCommandMenu} className="flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Search className="size-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd className="font-sans text-xs text-muted-foreground/70">⌘K</kbd>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {sections.has('board') && <ModeSwitch mode={mode} onNavigate={onNavigate} />}
        {mode === 'board' ? <BoardNav onNavigate={onNavigate} /> : <SessionsNav onNavigate={onNavigate} />}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-border p-2">
        {sections.has('usage') && <PoolMeter onNavigate={onNavigate} />}
        {permission === 'default' && (
          <button type="button" onClick={() => void allowNotifications()} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-muted-foreground hover:bg-accent hover:text-foreground">
            <Bell className="size-4" />
            Turn on notifications
          </button>
        )}
        <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
          <Settings2 className="size-4" />
          Settings
        </Link>
      </div>
    </nav>
  )
}

function useSessionKeys() {
  const sessions = useQuery(queries.sessions())
  const params = useParams({ strict: false }) as { readonly id?: string }
  const navigate = useNavigate()
  const visit = useVisit()
  const isBoard = useRouterState({ select: (state) => state.location.pathname === '/board' })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (isBoard || target.closest('input, textarea, select, [contenteditable=true], [role=dialog]') !== null || event.metaKey || event.ctrlKey || event.altKey) return
      const order = [...document.querySelectorAll<HTMLElement>('[data-session]')].map((element) => element.dataset['session'] ?? '')
      const index = order.indexOf(params.id ?? '')
      const move = (by: number) => {
        const next = order[Math.min(Math.max(index + by, 0), order.length - 1)]
        if (next === undefined) return
        void navigate({ to: '/sessions/$id', params: { id: next } })
        document.querySelector(`[data-session="${next}"]`)?.scrollIntoView({ block: 'nearest' })
      }
      const current = rowsOf(sessions.data ?? []).find((row) => row.session.id === params.id)
      if (event.key === 'j' || event.key === 'ArrowDown') move(1)
      else if (event.key === 'k' || event.key === 'ArrowUp') move(-1)
      else if (event.key === 'Enter' && current !== undefined) document.querySelector<HTMLTextAreaElement>('#prompt')?.focus()
      else if (event.key === 'e' && current !== undefined) visit.mutate({ id: current.session.id })
      else if (event.key === 'u' && current !== undefined) visit.mutate({ id: current.session.id, at: new Date(Date.parse(current.at) - 1000).toISOString() })
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sessions.data, params.id, navigate, visit, isBoard])
}

export function Shell() {
  useNotifications()
  useSessionKeys()
  return (
    <SidebarProvider storageKey="cmod-web-ui:sidebar-open" className="h-dvh overflow-hidden bg-background">
      <SidebarFrame collapsible="offcanvas" resizable={{ minWidth: 220, maxWidth: 480, storageKey: 'cmod-web-ui:sidebar-width' }} className="border-r border-sidebar-border">
        <Sidebar />
        <SidebarRail />
      </SidebarFrame>
      <SidebarInset className="h-dvh min-h-0 overflow-hidden">
        <Outlet />
      </SidebarInset>
      <CommandMenu />
    </SidebarProvider>
  )
}

export function MenuButton() {
  return <SidebarTrigger className="-ml-1.5 md:hidden" />
}

export function Header({ children, actions, className }: { readonly children: ReactNode; readonly actions?: ReactNode; readonly className?: string | undefined }) {
  return (
    <header className={cn('flex h-13 shrink-0 items-center gap-2 border-b border-border px-4 pt-[env(safe-area-inset-top)]', className)}>
      <MenuButton />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {actions}
    </header>
  )
}
