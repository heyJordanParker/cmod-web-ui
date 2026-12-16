import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { Bell, Cpu, Gauge, Layers, Menu, Monitor, ScrollText, Search, Settings2, X } from 'lucide-react'
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { rowsOf } from '../../shared/rows.js'
import { cn } from '../lib/cn.js'
import { connectionState, onConnection } from '../lib/events.js'
import { useNotifications, notificationState, allowNotifications } from '../lib/notifications.js'
import { queries } from '../lib/query.js'
import { CommandMenu, openCommandMenu } from './command-menu.js'

function NavLink({ to, icon, children, count, onNavigate }: { readonly to: string; readonly icon: ReactNode; readonly children: ReactNode; readonly count?: number; readonly onNavigate: () => void }) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-muted transition-colors hover:bg-hover hover:text-fg"
      activeProps={{ className: 'bg-hover !text-fg' }}
    >
      <span className="flex size-4 items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {count !== undefined && count > 0 && <span className="rounded-full bg-needs/15 px-1.5 text-xs font-medium text-needs">{count}</span>}
    </Link>
  )
}

function Sidebar({ onNavigate }: { readonly onNavigate: () => void }) {
  const meta = useQuery(queries.meta())
  const sessions = useQuery(queries.sessions())
  const computer = useQuery(queries.computer())
  const connection = useSyncExternalStore(onConnection, connectionState)
  const permission = useSyncExternalStore(notificationState.subscribe, notificationState.get)
  const sections = new Set(meta.data?.sections ?? [])
  const needs = rowsOf(sessions.data ?? []).filter((row) => row.group === 'needs').length
  return (
    <nav className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-3">
      <div className="flex items-center gap-2 px-2">
        <img src="/icon.svg" alt="" className="size-5" />
        <span className="font-semibold">cmod</span>
        <span className={cn('ml-auto size-2 rounded-full', connection === 'live' ? 'bg-working' : connection === 'lost' ? 'bg-danger' : 'bg-faint')} title={connection === 'live' ? 'Live' : connection === 'lost' ? 'Reconnecting to cmod-web-ui' : 'Connecting'} />
      </div>
      <button type="button" onClick={openCommandMenu} className="flex items-center gap-2 rounded-md border border-line bg-panel px-2 py-1.5 text-muted hover:text-fg">
        <Search className="size-3.5" />
        <span className="flex-1 text-left">Search or jump</span>
        <kbd className="text-xs text-faint">⌘K</kbd>
      </button>
      <div className="flex flex-col gap-0.5">
        <NavLink to="/sessions" icon={<Layers className="size-4" />} count={needs} onNavigate={onNavigate}>
          Sessions
        </NavLink>
        {sections.has('machines') && (
          <NavLink to="/machines" icon={<Cpu className="size-4" />} onNavigate={onNavigate}>
            Machines
          </NavLink>
        )}
        {sections.has('usage') && (
          <NavLink to="/usage" icon={<Gauge className="size-4" />} onNavigate={onNavigate}>
            Usage
          </NavLink>
        )}
      </div>
      {(computer.data?.length ?? 0) > 0 && (
        <div className="flex flex-col gap-0.5">
          <div className="px-2 pb-1 text-xs font-medium text-faint">This computer</div>
          {computer.data?.map((view) => (
            <NavLink key={`${view.mod}/${view.id}`} to={`/computer/${view.mod}/${view.id}`} icon={<Monitor className="size-4" />} onNavigate={onNavigate}>
              {view.title}
            </NavLink>
          ))}
        </div>
      )}
      <div className="mt-auto flex flex-col gap-0.5">
        {permission === 'default' && (
          <button type="button" onClick={() => void allowNotifications()} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-muted hover:bg-hover hover:text-fg">
            <Bell className="size-4" />
            Turn on notifications
          </button>
        )}
        <NavLink to="/log" icon={<ScrollText className="size-4" />} onNavigate={onNavigate}>
          Log
        </NavLink>
        <NavLink to="/settings" icon={<Settings2 className="size-4" />} onNavigate={onNavigate}>
          Settings
        </NavLink>
      </div>
    </nav>
  )
}

export function Shell() {
  const [isMenuOpen, setMenuOpen] = useState(false)
  const path = useRouterState({ select: (state) => state.location.pathname })
  useNotifications()
  useEffect(() => setMenuOpen(false), [path])
  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-panel md:block">
        <Sidebar onNavigate={() => undefined} />
      </aside>
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close the menu" className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel pt-[env(safe-area-inset-top)]">
            <button type="button" aria-label="Close the menu" className="absolute top-3 right-3 p-1 text-muted" onClick={() => setMenuOpen(false)}>
              <X className="size-4" />
            </button>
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
    <button type="button" aria-label="Open the menu" className="-ml-1 rounded-md p-1 text-muted hover:bg-hover md:hidden" onClick={() => openMenu()}>
      <Menu className="size-5" />
    </button>
  )
}

export function Header({ children, actions }: { readonly children: ReactNode; readonly actions?: ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-4 pt-[env(safe-area-inset-top)]">
      <MenuButton />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {actions}
    </header>
  )
}
