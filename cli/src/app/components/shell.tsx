import { Part, PlainLines } from './part.js'
import { PlainFile, PlainPlaces } from './plain-screen.js'
import { Notices } from './notice.js'
import { ForwardHost } from './forward.js'
import { GuestBar, SignInHost } from './sign-in.js'
import { useMutation } from '@tanstack/react-query'
import { Link, Outlet, useNavigate, useParams, useRouterState, useSearch } from '@tanstack/react-router'
import { Archive, Bell, BellOff, Bot, CheckCheck, ChevronRight, Ellipsis, FolderInput, Gauge, Hash, ListFilter, MessagesSquare, Pencil, Plus, RotateCw, Search, Settings2, SquarePen, TextSearch, Trash2 } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react'
import { rowsOf } from '../../shared/rows.js'
import { unreadCount, unreadIn } from '../../shared/activity.js'
import { useIsGuest } from '../lib/account.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/utils.js'
import { useIsBehind } from '../lib/version.js'
import type { Section } from '../../shared/board.js'
import { useFilterThreads } from '../lib/filters.js'
import { useNotifications } from '../lib/notifications.js'
import { useKeptBoardPlace } from '../lib/board-place.js'
import { withFields } from '../../shared/early.js'
import type { Sidebar as SidebarLayout } from '../../shared/board.js'
import { change, useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { baseSection, directSection, moved, sectionMoved, sectionsOf } from '../../shared/board-sections.js'
import { agentIn } from '../../shared/direct.js'
import { DirectMessages, MessageAnAgent } from './direct-messages.js'
import { AgentsNav } from './agents-nav.js'
import { until } from '../../shared/pool-bar.js'
import { PoolBar, PoolPace } from './pool-bar.js'
import { CommandMenu, openCommandMenu } from './command-menu.js'
import { OpenArtifact } from './artifact.js'
import { FilePreview } from './file-preview.js'
import { SearchPane } from './search-pane.js'
import { openPane, usePane } from '../lib/search-pane.js'
import { CustomTimeHost } from './remind.js'
import { useLevelItems, usePauseItem } from './notification-settings.js'
import { MarkAllRead, useMarkAllReadKey, useMarkChannelRead } from './mark-all-read.js'
import { Asking } from './asked.js'
import { SectionName, useFolded } from './sections.js'
import { ChannelNameDialog, ConfirmDialog, useChannelActions } from './channel-actions.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'
import { AppContextMenu, ContextMenu, MenuActions, sidebarModeKey, type Action } from './ui/context-menu.js'
import { Sidebar as SidebarFrame, SidebarInset, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar } from './ui/sidebar.js'
import { Loading } from './loading.js'


function PoolMeter({ onNavigate }: { readonly onNavigate: () => void }) {
  const usage = useShown(queries.usage())
  const pool = usage.data?.reading?.status.pool
  if (pool === undefined)
    return (
      <Link to="/usage" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
        <Gauge className="size-4" />
        <span className="flex-1">Usage</span>
        {usage.data?.problem != null && <span className="text-xs text-warning">Pool unread</span>}
      </Link>
    )
  const now = usage.data?.reading?.status.now ?? ''
  return (
    <Link to="/usage" onClick={onNavigate} className="flex flex-col gap-1.5 rounded-control px-2.5 py-2 text-xs text-muted-foreground tabular-nums hover:bg-accent" activeProps={{ className: 'bg-accent' }}>
      <span className="flex items-baseline justify-between">
        <span>Pool</span>
        <span className="text-foreground">{Math.round(pool.used * 100)}%</span>
      </span>
      <PoolBar used={pool.used} even={pool.even} className="h-1" />
      <span>
        <PoolPace pool={pool} />{' · '}
        {pool.next_refill !== undefined && `next refill in ${until(pool.next_refill, now)} · `}
        {pool.agents} {pool.agents === 1 ? 'agent' : 'agents'}
      </span>
    </Link>
  )
}

function Count({ channel }: { readonly channel: string }) {
  const listing = useFilterThreads([{ channels: [channel], labels: [] }], { hideReminded: true })
  return listing.threads.length > 0 ? <span className="text-xs text-muted-foreground/70 tabular-nums">{listing.threads.length}</span> : null
}

const tab = 'flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground'

type Mode = 'agents' | 'board'

const modeKey = sidebarModeKey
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
  useKeptBoardPlace()
  const mode = useSyncExternalStore(onMode, modeNow)
  const href = useRouterState({ select: (state) => state.location.href })
  const isBoardPage = useRouterState({ select: (state) => state.location.pathname === '/board' })
  useEffect(() => {
    if (isBoardPage) setMode('board')
  }, [isBoardPage])
  useEffect(() => localStorage.setItem(lastPageKey, JSON.stringify({ ...lastPages(), [isBoardPage ? 'board' : mode]: href })), [href, mode, isBoardPage])
  return mode
}

function ModeSwitch({ mode, onNavigate }: { readonly mode: Mode; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  useMentionsBadge()
  const [isAsking, setAsking] = useMarkAllReadKey()
  const go = (to: Mode) => {
    setMode(to)
    const page = lastPages()[to]
    void navigate({ href: to === 'agents' && page.startsWith('/board') ? '/' : page })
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
      <Asking>{isAsking && <MarkAllRead onDone={() => setAsking(false)} />}</Asking>
    </div>
  )
}

const blankRule = [{ channels: [], labels: [] }]

function useSidebarSections() {
  const sidebar = useShown(queries.sidebar())
  const save = useMutation({
    mutationFn: (sections: readonly Section[]) => change({ lane: 'sidebar', draws: [{ key: queries.sidebar().queryKey, isExact: true, draw: (held: SidebarLayout) => withFields(held, { sections: [...sections] }) }], refused: 'Sidebar not changed', send: () => read(api.board.sidebar.$put({ json: { sections: [...sections] } })) }),
  })
  return { saved: sidebar.data?.sections ?? [], save: (sections: readonly Section[]) => save.mutate(sections), error: sidebar.error }
}


const ForYou = ({ count, className }: { readonly count: number; readonly className: string }) => <span aria-label={`${count} waiting on your answer`} className={cn('text-xs font-normal text-muted-foreground tabular-nums', className)}>{count}</span>

const dragType = 'text/x-cmod-channel'

const sectionType = 'text/x-cmod-section'

function ChannelLink({ channel, isDynamic, section, sections, isHere, isUnread, forYou, onNavigate, onMove, onDropBefore, onAct }: { readonly channel: string; readonly isDynamic: boolean; readonly section: string; readonly sections: readonly Section[]; readonly isHere: boolean; readonly isUnread: boolean; readonly forYou: number; readonly onNavigate: () => void; readonly onMove: (to: string) => void; readonly onDropBefore: (dragged: string) => void; readonly onAct: (does: 'rename' | 'archive' | 'delete') => void }) {
  const [isOver, setOver] = useState(false)
  const navigate = useNavigate()
  const actions: Action[] = [
    { label: 'Rename channel', icon: <Pencil />, onSelect: () => onAct('rename') },
    { label: 'Move to', icon: <FolderInput />, items: sections.filter((each) => each.id !== directSection).map((each) => ({ label: each.name, isDisabled: each.id === section, onSelect: () => onMove(each.id) })) },
    ...(isDynamic ? [] : [{ label: 'Archive channel', icon: <Archive />, onSelect: () => onAct('archive') }]),
    null,
    { label: 'Delete channel', icon: <Trash2 />, isDestructive: true, onSelect: () => onAct('delete') },
  ]
  const open: Action = { label: 'Open', icon: <Hash />, onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { channel } })) }
  const markRead = useMarkChannelRead(channel)
  const read: Action = { label: 'Mark as read', icon: <CheckCheck />, isDisabled: markRead.count === 0, onSelect: markRead.mark }
  const notifications = useLevelItems(isDynamic ? undefined : channel)
  const isMuted = notifications.level === 'mute'
  const menu: Action[] = isDynamic ? [open, read, null, ...actions] : [open, read, notifications.item, null, ...actions]
  return (
    <ContextMenu items={menu}>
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
        <span className={cn('min-w-0 flex-1 truncate', isMuted ? 'text-muted-foreground/50' : isUnread && 'font-semibold text-foreground')}>{channel}</span>
        {isMuted && <BellOff aria-label="Muted" className="size-3 shrink-0 text-muted-foreground/50 group-hover/channel:invisible" />}
        {isDynamic && <span className="group-hover/channel:invisible"><Count channel={channel} /></span>}
        {forYou > 0 && <ForYou count={forYou} className="group-hover/channel:invisible" />}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger render={<button type="button" aria-label={`${channel} options`} className="absolute right-1 rounded p-0.5 text-muted-foreground opacity-0 group-hover/channel:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
          <Ellipsis className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuActions items={isDynamic ? actions : [read, notifications.item, null, ...actions]} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    </ContextMenu>
  )
}


function ActivityLink({ isHere, onNavigate }: { readonly isHere: boolean; readonly onNavigate: () => void }) {
  const activity = useShown(queries.activity())
  const count = unreadCount(activity.data ?? [])
  const [isAsking, setAsking] = useState(false)
  const navigate = useNavigate()
  const pause = usePauseItem()
  const items: Action[] = [
    { label: 'Mark all as read', shortcut: '⇧Esc', icon: <CheckCheck />, isDisabled: count === 0, onSelect: () => setAsking(true) },
    pause.item,
    null,
    { label: 'Open Activity', icon: <Bell />, onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { view: 'activity' } })) },
  ]
  return (
    <>
      <ContextMenu items={items}>
        <Link to="/board" search={{ view: 'activity' }} onClick={onNavigate} className={cn('mb-3 flex items-center gap-2 rounded-control px-2.5 py-1 text-muted-foreground hover:bg-accent hover:text-foreground', isHere && 'bg-accent !text-foreground')}>
          {pause.paused === null ? <Bell className="size-3.5 shrink-0" /> : <BellOff className="size-3.5 shrink-0" aria-label="Notifications paused" />}
          <span className={cn('flex-1', count > 0 && 'font-semibold text-foreground')}>Activity</span>
          {pause.paused !== null && <span className="text-[11px] text-muted-foreground">Paused</span>}
          {count > 0 && <span aria-label={`${count} unread`} className="rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white tabular-nums">{count}</span>}
        </Link>
      </ContextMenu>
      <Asking>{isAsking && <MarkAllRead onDone={() => setAsking(false)} />}</Asking>
    </>
  )
}

function useMentionsBadge(): void {
  const activity = useShown(queries.activity())
  const count = unreadCount(activity.data ?? [])
  useEffect(() => {
    document.title = count > 0 ? `(${count}) cmod` : 'cmod'
    void (count > 0 ? navigator.setAppBadge?.(count) : navigator.clearAppBadge?.())?.catch(() => undefined)
  }, [count])
}

function BoardNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const channels = useShown(queries.channels())
  useEffect(() => void queryClient.prefetchQuery(queries.threads([], [])), [])
  const [naming, setNaming] = useState<{ readonly id: string | null; readonly name: string } | null>(null)
  const [acting, setActing] = useState<{ readonly does: 'create' | 'rename' | 'delete'; readonly channel: string } | null>(null)
  const [isAdding, setAdding] = useState(false)
  /** The section a dragged one is over. */
  const [over, setOver] = useState<string | null>(null)
  const actions = useChannelActions()
  const navigate = useNavigate()
  const [folded, fold] = useFolded('cmod-web-ui:folded-sections')
  const { saved, save, error } = useSidebarSections()
  const marks = useShown(queries.readMarks())
  const forYou = unreadIn(useShown(queries.activity()).data ?? [])
  const unread = new Set((marks.data ?? []).filter((mark) => mark.unread > 0 && mark.snoozed === null).map((mark) => mark.channel))
  const named = (channels.data ?? []).filter((each) => !each.channel.includes(':') && !each.channel.startsWith('#') && agentIn(each.channel) === undefined).toSorted((a, b) => a.channel.localeCompare(b.channel))
  const dynamic = new Set(named.filter((each) => each.rules !== undefined).map((each) => each.channel))
  const sections = sectionsOf(saved, named.map((each) => each.channel))
  const move = (channel: string, to: string, before: string | null) => save(moved(sections, channel, to, before))
  const isActivity = useRouterState({ select: (state) => state.location.pathname === '/board' && (state.location.search as { readonly view?: string }).view === 'activity' })
  const openChannel = useRouterState({ select: (state) => (state.location.pathname === '/board' ? (state.location.search as { readonly channel?: string }).channel : undefined) })
  const creating: Action[] = [
    { label: 'Create a channel', onSelect: () => setActing({ does: 'create', channel: '' }) },
    { label: 'Create a dynamic channel', onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { rules: blankRule } })) },
    { label: 'Create a section', onSelect: () => setNaming({ id: null, name: '' }) },
  ]
  const moving = (id: string): Action[] => {
    const at = sections.findIndex((each) => each.id === id)
    const over = (step: 1 | -1) => sections[at + step]
    const to = (step: 1 | -1) => save(sectionMoved(sections, id, over(step)?.id ?? id))
    return [
      { label: 'Move section up', isDisabled: at === 0, onSelect: () => to(-1) },
      { label: 'Move section down', isDisabled: over(1) === undefined, onSelect: () => to(1) },
    ]
  }
  const sectionActions = (id: string, name: string, isBase: boolean): Action[] => id === directSection ? [{ label: 'Message an agent', onSelect: () => setAdding(true) }, null, ...moving(id)] : [
    ...creating,
    null,
    ...moving(id),
    ...(isBase ? [] : [{ label: 'Rename section', onSelect: () => setNaming({ id, name }) }, null, { label: 'Delete section', isDestructive: true, onSelect: () => save(sections.filter((each) => each.id !== id)) }]),
  ]
  const row = (channel: string, section: string) => <Part key={channel} name="a channel in the sidebar" of={channel} plain={() => <PlainLines className="px-2.5 py-1" lines={[{ text: channel, to: `/board?channel=${encodeURIComponent(channel)}` }]} />}><ChannelLink channel={channel} section={section} sections={sections} isHere={openChannel === channel} isUnread={unread.has(channel) || forYou.has(channel)} forYou={forYou.get(channel) ?? 0} onNavigate={onNavigate} isDynamic={dynamic.has(channel)} onMove={(to) => move(channel, to, null)} onDropBefore={(dragged) => move(dragged, section, channel)} onAct={(does) => (does === 'archive' ? actions.archive.mutate(channel, { onSuccess: () => openChannel === channel && void navigate({ to: '/board', search: {} }) }) : setActing({ does, channel }))} /></Part>
  return (
    <ContextMenu items={[...creating, null, reload]}>
    <div className="flex-1">
      <ActivityLink isHere={isActivity} onNavigate={onNavigate} />
      {channels.isPending && <Loading rows={8} className="px-2.5 py-1" />}
      {(error ?? actions.error) !== null && <p className="px-2.5 py-1 text-xs text-destructive">{(error ?? actions.error)?.message}</p>}
      {sections.map((section) => {
        const isFolded = folded.has(section.id)
        const isBase = section.id === baseSection
        const hidden = isFolded ? section.channels.reduce((sum, channel) => sum + (forYou.get(channel) ?? 0), 0) : 0
        return (
          <section
            key={section.id}
            className={cn('group/section mb-3 rounded-control', over === section.id && 'shadow-[inset_0_2px_0_var(--color-primary)]')}
            onDragOver={(event) => {
              const isSection = event.dataTransfer.types.includes(sectionType)
              if (isSection) setOver(section.id)
              if (isSection || (section.id !== directSection && event.dataTransfer.types.includes(dragType))) event.preventDefault()
            }}
            onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(null)}
            onDrop={(event) => {
              setOver(null)
              const placed = event.dataTransfer.getData(sectionType)
              if (placed !== '') return void (placed !== section.id && save(sectionMoved(sections, placed, section.id)))
              const dragged = event.dataTransfer.getData(dragType)
              if (dragged !== '' && !event.defaultPrevented) move(dragged, section.id, null)
            }}
          >
            <ContextMenu items={sectionActions(section.id, section.name, isBase)}>
            <h2 draggable onDragStart={(event) => event.dataTransfer.setData(sectionType, section.id)} className="relative flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-muted-foreground/70">
              <button type="button" onClick={() => fold(section.id)} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
                <ChevronRight className={cn('size-3.5 shrink-0 transition-transform', !isFolded && 'rotate-90')} />
                <span className="truncate">{section.name}</span>
              </button>
              {hidden > 0 && <ForYou count={hidden} className="group-hover/section:invisible" />}
              <DropdownMenu>
                <DropdownMenuTrigger render={<button type="button" aria-label={`${section.name} options`} className="absolute right-2.5 rounded p-0.5 opacity-0 group-hover/section:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
                  {isBase || section.id === directSection ? <Plus className="size-3.5" /> : <Ellipsis className="size-3.5" />}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <MenuActions items={sectionActions(section.id, section.name, isBase)} />
                </DropdownMenuContent>
              </DropdownMenu>
            </h2>
            </ContextMenu>
            {!isFolded && section.channels.map((channel) => row(channel, section.id))}
            {!isFolded && section.id === directSection && <DirectMessages openChannel={openChannel} unread={unread} onAdd={() => setAdding(true)} onNavigate={onNavigate} />}
            {!isFolded && section.id !== directSection && section.channels.length === 0 && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Drag a channel here</p>}
          </section>
        )
      })}
      <MessageAnAgent isOpen={isAdding} setOpen={setAdding} onNavigate={onNavigate} />
      <Asking>{acting?.does === 'create' && <ChannelNameDialog title="Create a channel" description="Agents and people post threads in it, on every machine." initial="" action="Create" onDone={(path) => (setActing(null), path !== null && actions.create.mutate({ path }, { onSuccess: () => (onNavigate(), void navigate({ to: '/board', search: { channel: path } })) }))} />}</Asking>
      <Asking>{acting?.does === 'rename' && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={acting.channel} action="Rename" onDone={(to) => (setActing(null), to !== null && to !== acting.channel && actions.rename.mutate({ path: acting.channel, to }, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: { channel: to } }) }))} />}</Asking>
      <Asking>{acting?.does === 'delete' && <ConfirmDialog title={`Delete #${acting.channel}?`} description={dynamic.has(acting.channel) ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setActing(null), isConfirmed && actions.remove.mutate(acting.channel, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: {} }) }))} />}</Asking>
      <Asking>{naming !== null && (
        <SectionName
          title={naming.id === null ? 'Create a section' : 'Rename section'}
          initial={naming.name}
          onDone={(name) => {
            if (name !== null) save(naming.id === null ? [{ id: `section-${Date.now().toString(36)}`, name, channels: [] }, ...sections] : sections.map((each) => (each.id === naming.id ? { ...each, name } : each)))
            setNaming(null)
          }}
        />
      )}</Asking>
    </div>
    </ContextMenu>
  )
}

export const reload: Action = { label: 'Reload', icon: <RotateCw />, onSelect: () => location.reload() }

/** T3 Code's update sign, which floats over the end of the sidebar's list. */
function UpdateSign() {
  return (
    <div className="absolute inset-x-2 bottom-2 flex h-9 items-center rounded-control border border-border bg-popover bg-linear-to-r from-accent to-accent text-xs shadow-lg">
      <span className="flex-1 truncate pl-2.5">Update ready</span>
      <button type="button" onClick={() => location.reload()} className="self-stretch pr-2.5 pl-1.5 underline decoration-muted-foreground/60 underline-offset-3 hover:decoration-current">
        Refresh
      </button>
    </div>
  )
}

function Sidebar() {
  const { setOpenMobile } = useSidebar()
  const onNavigate = () => setOpenMobile(false)
  const meta = useShown(queries.meta())
  const sections = new Set(meta.data?.sections ?? [])
  const chosen = useMode()
  const mode = sections.has('board') ? chosen : 'agents'
  const isBehind = useIsBehind()
  return (
    <nav className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-2 px-3">
        <Link to={mode === 'board' ? '/board' : '/'} onClick={onNavigate} className="-ml-1 flex items-center gap-2 rounded-control px-1 py-0.5 hover:bg-accent" aria-label={mode === 'board' ? 'Post to the Board' : 'New session'}>
          <img src="/icon.svg" alt="" className="size-5" />
          <span className="font-semibold tracking-tight">cmod</span>
        </Link>
        <Link to={mode === 'board' ? '/board' : '/'} onClick={onNavigate} className="ml-auto rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={mode === 'board' ? 'New message' : 'New session'} title={mode === 'board' ? 'New message' : 'New session'}>
          <SquarePen className="size-4" />
        </Link>
      </div>
      <div className="flex items-center gap-0.5 px-2 pb-2">
        <button type="button" onClick={openCommandMenu} className="flex flex-1 items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Search className="size-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd className="font-sans text-xs text-muted-foreground/70">⌘K</kbd>
        </button>
        <button type="button" onClick={() => (onNavigate(), openPane())} aria-label="Search posts and files" title="Search posts and files (⇧⌘F)" className="rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <TextSearch className="size-4" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-3', isBehind && 'scroll-pb-13 mask-b-from-[calc(100%-2.75rem)] mask-b-to-[calc(100%-0.5rem)] pb-13')}>
          {sections.has('board') && <ModeSwitch mode={mode} onNavigate={onNavigate} />}
          {mode === 'board' ? <BoardNav onNavigate={onNavigate} /> : <AgentsNav onNavigate={onNavigate} />}
        </div>
        {isBehind && <UpdateSign />}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-border p-2">
        {sections.has('usage') && <PoolMeter onNavigate={onNavigate} />}
        <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
          <Settings2 className="size-4" />
          Settings
        </Link>
      </div>
    </nav>
  )
}

function useSessionKeys() {
  const sessions = useShown(queries.sessions())
  const params = useParams({ strict: false }) as { readonly id?: string }
  const navigate = useNavigate()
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
      if (event.key === 'ArrowDown') move(1)
      else if (event.key === 'ArrowUp') move(-1)
      else if (event.key === 'Enter' && current !== undefined) document.querySelector<HTMLElement>('#prompt')?.focus()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sessions.data, params.id, navigate, isBoard])
}

/** A menu or a notice over the screen holds nothing of its own. */
const nothing = () => null

/** A part that stands over the screen. It is drawn again at the next place. */
function Over({ name, plain, children }: Pick<ComponentProps<typeof Part>, 'name' | 'plain' | 'children'>) {
  const at = useRouterState({ select: ({ location }) => location.href })
  return (
    <Part name={name} of={at} plain={plain}>
      {children}
    </Part>
  )
}

export function Shell() {
  const isGuest = useIsGuest()
  useNotifications()
  useSessionKeys()
  const isSearching = usePane().isOpen
  const { file, version } = useSearch({ strict: false }) as { readonly file?: string; readonly version?: string }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'f' || !event.shiftKey || !(event.metaKey || event.ctrlKey) || event.altKey) return
      event.preventDefault()
      openPane()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <SidebarProvider storageKey="cmod-web-ui:sidebar-open" className={cn('h-dvh overflow-hidden bg-background', isSearching && 'is-searching', (file ?? version) !== undefined && 'is-previewing')}>
      <SidebarFrame collapsible="offcanvas" resizable={{ minWidth: 220, maxWidth: 480, storageKey: 'cmod-web-ui:sidebar-width' }} className="border-r border-sidebar-border">
        <Part name="the sidebar" plain={() => <PlainPlaces />}>
          <Sidebar />
        </Part>
        <SidebarRail />
      </SidebarFrame>
      <div className="flex min-w-0 flex-1">
        <SidebarInset className={cn('h-dvh min-h-0 overflow-hidden', isGuest && '[--safe-top:0px]')}>
          <GuestBar />
          <Outlet />
          <Part name="the notices" plain={nothing}>
            <Notices />
          </Part>
        </SidebarInset>
        {isSearching && (
          <Part name="the search" plain={nothing}>
            <SearchPane />
          </Part>
        )}
      </div>
      <Over name="the file preview" plain={() => <PlainFile />}>
        <FilePreview />
      </Over>
      <Over name="an artifact in full screen" plain={nothing}>
        <OpenArtifact />
      </Over>
      <Over name="the command menu" plain={nothing}>
        <CommandMenu />
      </Over>
      <Over name="the time picker" plain={nothing}>
        <CustomTimeHost />
      </Over>
      <Over name="the forward window" plain={nothing}>
        <ForwardHost />
      </Over>
      <Over name="the question to sign in" plain={nothing}>
        <SignInHost />
      </Over>
      <Over name="the menu of a right click" plain={nothing}>
        <AppContextMenu />
      </Over>
    </SidebarProvider>
  )
}

export function MenuButton() {
  return <SidebarTrigger className="-ml-1.5 md:hidden" />
}

export function Header({ children, actions, className }: { readonly children: ReactNode; readonly actions?: ReactNode; readonly className?: string | undefined }) {
  return (
    <header className={cn('flex h-13 shrink-0 items-center gap-2 border-b border-border px-4 pt-[var(--safe-top,env(safe-area-inset-top))]', className)}>
      <MenuButton />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {actions}
    </header>
  )
}
