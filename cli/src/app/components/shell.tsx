import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, Outlet, useNavigate, useParams, useRouterState } from '@tanstack/react-router'
import { Bell, Bot, ChevronRight, Gauge, Hash, ListFilter, Loader2, Menu, MessagesSquare, Plus, Search, Settings2, SquarePen } from 'lucide-react'
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { rowsOf, type Row } from '../../shared/rows.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { connectionState, onConnection } from '../lib/events.js'
import type { Filter } from '../../shared/board.js'
import { useFilterThreads } from '../lib/filters.js'
import { allowNotifications, notificationState, useNotifications } from '../lib/notifications.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { CommandMenu, openCommandMenu } from './command-menu.js'

const collapsedKey = 'cmod-web-ui:collapsed-projects'

export function useVisit() {
  return useMutation({
    mutationFn: ({ id, at }: { readonly id: string; readonly at?: string }) => read(api.sessions[':id'].visit.$post({ param: { id }, json: at === undefined ? {} : { at } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}

function StatusMark({ row }: { readonly row: Row }) {
  if (row.group === 'working') return <Loader2 className="size-3.5 shrink-0 animate-spin text-muted" aria-label="Working" />
  if (row.group === 'needs') return <span className="size-2 shrink-0 rounded-full bg-needs" aria-label="Needs you" />
  if (row.group === 'replied') return <span className="size-2 shrink-0 rounded-full bg-replied" aria-label="Unread reply" />
  return <span className="size-2 shrink-0" />
}

function SessionRow({ row, here, isSelected, showReason, onNavigate }: { readonly row: Row; readonly here: string | undefined; readonly isSelected: boolean; readonly showReason: boolean; readonly onNavigate: () => void }) {
  const machine = row.session.device !== undefined && row.session.device.id !== here ? row.session.device.name : undefined
  return (
    <Link
      to="/sessions/$id"
      params={{ id: row.session.id }}
      onClick={onNavigate}
      data-session={row.session.id}
      className={cn('group flex flex-col gap-0.5 rounded-control px-2.5 py-1.5 transition-colors hover:bg-hover', isSelected && 'bg-hover')}
    >
      <span className="flex items-center gap-2">
        <span className="flex w-3.5 shrink-0 justify-center">
          <StatusMark row={row} />
        </span>
        <span className={cn('min-w-0 flex-1 truncate', row.isUnread || isSelected ? 'text-fg' : 'text-muted group-hover:text-fg', row.isUnread && 'font-medium')}>{row.session.title || 'Untitled session'}</span>
        {machine !== undefined && <span className="max-w-20 shrink-0 truncate text-xs text-faint">{machine}</span>}
        <span className="shrink-0 text-xs text-faint tabular-nums">{ago(row.at)}</span>
      </span>
      {showReason && row.reason !== '' && <span className={cn('truncate pl-[22px] text-xs', row.group === 'needs' ? 'text-needs' : 'text-faint')}>{row.reason.split('\n')[0]}</span>}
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
      <Link to="/usage" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted hover:bg-hover hover:text-fg" activeProps={{ className: 'bg-hover !text-fg' }}>
        <Gauge className="size-4" />
        <span className="flex-1">Usage</span>
        {usage.data?.problem != null && <span className="text-xs text-warning">Pool unread</span>}
      </Link>
    )
  const ahead = pool.pace
  return (
    <Link to="/usage" onClick={onNavigate} className="flex flex-col gap-1.5 rounded-control px-2.5 py-2 hover:bg-hover" activeProps={{ className: 'bg-hover' }}>
      <span className="flex items-baseline justify-between text-xs">
        <span className="text-muted">Pool</span>
        <span className="tabular-nums">
          <span className="text-fg">{Math.round(pool.used * 100)}%</span>
          {ahead !== undefined && Math.abs(ahead) >= 0.01 && <span className={cn('ml-1.5', ahead > 0.25 ? 'text-danger' : ahead > 0.05 ? 'text-warning' : 'text-faint')}>{`${Math.round(Math.abs(ahead) * 100)}% ${ahead > 0 ? 'over' : 'under'}`}</span>}
        </span>
      </span>
      <span className="relative h-1 overflow-hidden rounded-full bg-line">
        <span className={cn('absolute inset-y-0 left-0 rounded-full', pool.used >= 0.95 ? 'bg-danger' : 'bg-accent')} style={{ width: `${Math.min(100, pool.used * 100)}%` }} />
        <span className="absolute inset-y-0 w-px bg-fg/60" style={{ left: `${pool.even * 100}%` }} />
      </span>
    </Link>
  )
}

function FilterLink({ filter, onNavigate }: { readonly filter: Filter; readonly onNavigate: () => void }) {
  const listing = useFilterThreads(filter.rules)
  const search = useRouterState({ select: (state) => state.location.search as { readonly filter?: string } })
  const path = useRouterState({ select: (state) => state.location.pathname })
  const isHere = path === '/board' && search.filter === filter.id
  return (
    <Link to="/board" search={{ filter: filter.id }} onClick={onNavigate} className={cn('flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted hover:bg-hover hover:text-fg', isHere && 'bg-hover !text-fg')}>
      <ListFilter className="size-4" />
      <span className="min-w-0 flex-1 truncate">{filter.name}</span>
      {listing.threads.length > 0 && <span className="text-xs text-faint tabular-nums">{listing.threads.length}</span>}
    </Link>
  )
}

const tab = 'flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1 text-[13px] font-medium text-muted transition-colors hover:text-fg'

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
    <div role="tablist" className="mb-2 flex gap-0.5 rounded-control bg-hover/60 p-0.5">
      <button type="button" role="tab" aria-selected={mode === 'agents'} onClick={() => go('agents')} className={cn(tab, mode === 'agents' && 'bg-panel text-fg shadow-sm')}>
        <Bot className="size-3.5" /> Agents
      </button>
      <button type="button" role="tab" aria-selected={mode === 'board'} onClick={() => go('board')} className={cn(tab, mode === 'board' && 'bg-panel text-fg shadow-sm')}>
        <MessagesSquare className="size-3.5" /> Board
      </button>
    </div>
  )
}

const blankRule = [{ channels: [], labels: [] }]

function ChannelLink({ channel, isHere, onNavigate }: { readonly channel: string; readonly isHere: boolean; readonly onNavigate: () => void }) {
  return (
    <Link to="/board" search={{ rules: [{ channels: [channel], labels: [] }] }} onClick={onNavigate} className={cn('flex items-center gap-2 rounded-control px-2.5 py-1 text-muted hover:bg-hover hover:text-fg', isHere && 'bg-hover !text-fg')}>
      <Hash className="size-3.5 shrink-0 text-faint" />
      <span className="min-w-0 flex-1 truncate">{channel}</span>
    </Link>
  )
}

const week = 7 * 86_400_000

function BoardNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const filters = useQuery(queries.filters())
  const channels = useQuery(queries.channels())
  const [isMore, setMore] = useState(false)
  const named = (channels.data ?? []).filter((each) => !each.channel.includes(':')).toSorted((a, b) => a.channel.localeCompare(b.channel))
  const active = named.filter((each) => Date.now() - Date.parse(each.at) < week)
  const idle = named.filter((each) => Date.now() - Date.parse(each.at) >= week)
  const search = useRouterState({ select: (state) => state.location.search as { readonly filter?: string; readonly rules?: readonly { readonly channels: readonly string[]; readonly labels: readonly string[] }[] } })
  const openChannel = search.filter === undefined && search.rules?.length === 1 && search.rules[0]?.labels.length === 0 && search.rules[0].channels.length === 1 ? search.rules[0].channels[0] : undefined
  return (
    <>
      <section className="mb-3">
        <h2 className="flex items-center px-2.5 py-1 text-xs font-medium text-faint">
          <span className="flex-1">Views</span>
          <Link to="/board" search={{ rules: blankRule }} onClick={onNavigate} aria-label="New view" title="New view" className="rounded p-0.5 hover:bg-hover hover:text-fg">
            <Plus className="size-3.5" />
          </Link>
        </h2>
        {(filters.data ?? []).map((filter) => (
          <FilterLink key={filter.id} filter={filter} onNavigate={onNavigate} />
        ))}
      </section>
      <section className="mb-3">
        <h2 className="px-2.5 py-1 text-xs font-medium text-faint">Channels</h2>
        {channels.isPending && <p className="px-2.5 py-1 text-xs text-faint">Reading channels…</p>}
        {active.map((each) => (
          <ChannelLink key={each.channel} channel={each.channel} isHere={openChannel === each.channel} onNavigate={onNavigate} />
        ))}
        {idle.length > 0 && (
          <>
            <button type="button" onClick={() => setMore(!isMore)} className="flex w-full items-center gap-1.5 rounded-control px-2.5 py-1 text-xs text-faint hover:text-muted">
              <ChevronRight className={cn('size-3.5 transition-transform', isMore && 'rotate-90')} />
              More channels <span>{idle.length}</span>
            </button>
            {isMore && idle.map((each) => <ChannelLink key={each.channel} channel={each.channel} isHere={openChannel === each.channel} onNavigate={onNavigate} />)}
          </>
        )}
      </section>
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
      {sessions.isPending && <p className="px-2.5 py-2 text-xs text-faint">Reading sessions…</p>}
      {sessions.isError && <p className="px-2.5 py-2 text-xs text-danger">{sessions.error.message}</p>}
      {attention.length > 0 && (
        <section className="mb-3">
          <h2 className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-needs">
            Needs you <span className="text-faint">{attention.length}</span>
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
            <button type="button" onClick={() => toggle(project)} className="flex w-full items-center gap-1.5 rounded-control px-2.5 py-1 text-xs font-medium text-faint hover:text-muted">
              <ChevronRight className={cn('size-3.5 transition-transform', !isCollapsed && 'rotate-90')} />
              <span className="truncate">{project}</span>
              <span className="font-normal">{inProject.length}</span>
            </button>
            {!isCollapsed && inProject.map((row) => <SessionRow key={row.session.id} row={row} here={here} isSelected={row.session.id === params.id} showReason={false} onNavigate={onNavigate} />)}
          </section>
        )
      })}
      {sessions.data !== undefined && rows.length === 0 && <p className="px-2.5 py-2 text-xs text-faint">No session runs on any machine.</p>}
    </>
  )
}

function Sidebar({ onNavigate }: { readonly onNavigate: () => void }) {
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
        <span className={cn('size-1.5 rounded-full', connection === 'live' ? 'bg-working' : connection === 'lost' ? 'bg-danger' : 'bg-faint')} title={connection === 'live' ? 'Live' : connection === 'lost' ? 'Reconnecting' : 'Connecting'} />
        <Link to="/" onClick={onNavigate} className="ml-auto rounded-control p-1.5 text-muted hover:bg-hover hover:text-fg" aria-label="New session" title="New session">
          <SquarePen className="size-4" />
        </Link>
      </div>
      <div className="px-2 pb-2">
        <button type="button" onClick={openCommandMenu} className="flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 text-muted hover:bg-hover hover:text-fg">
          <Search className="size-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd className="font-sans text-xs text-faint">⌘K</kbd>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {sections.has('board') && <ModeSwitch mode={mode} onNavigate={onNavigate} />}
        {mode === 'board' ? <BoardNav onNavigate={onNavigate} /> : <SessionsNav onNavigate={onNavigate} />}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-line p-2">
        {sections.has('usage') && <PoolMeter onNavigate={onNavigate} />}
        {permission === 'default' && (
          <button type="button" onClick={() => void allowNotifications()} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-muted hover:bg-hover hover:text-fg">
            <Bell className="size-4" />
            Turn on notifications
          </button>
        )}
        <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted hover:bg-hover hover:text-fg" activeProps={{ className: 'bg-hover !text-fg' }}>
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
  const [isMenuOpen, setMenuOpen] = useState(false)
  const path = useRouterState({ select: (state) => state.location.pathname })
  useNotifications()
  useSessionKeys()
  useEffect(() => setMenuOpen(false), [path])
  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      <aside className="hidden w-72 shrink-0 border-r border-line bg-panel md:block">
        <Sidebar onNavigate={() => undefined} />
      </aside>
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close the menu" className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[85vw] max-w-80 border-r border-line bg-panel pt-[env(safe-area-inset-top)]">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <MenuContext.Provider value={() => setMenuOpen(true)}>
          <Outlet />
        </MenuContext.Provider>
      </main>
      <CommandMenu />
    </div>
  )
}

const MenuContext = createContext<() => void>(() => undefined)

export function MenuButton() {
  const openMenu = useContext(MenuContext)
  return (
    <button type="button" aria-label="Open the menu" className="-ml-1.5 rounded-control p-1.5 text-muted hover:bg-hover md:hidden" onClick={() => openMenu()}>
      <Menu className="size-5" />
    </button>
  )
}

export function Header({ children, actions, className }: { readonly children: ReactNode; readonly actions?: ReactNode; readonly className?: string | undefined }) {
  return (
    <header className={cn('flex h-13 shrink-0 items-center gap-2 border-b border-line px-4 pt-[env(safe-area-inset-top)]', className)}>
      <MenuButton />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {actions}
    </header>
  )
}
