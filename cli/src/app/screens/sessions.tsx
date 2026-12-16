import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, Outlet, useNavigate, useParams } from '@tanstack/react-router'
import { ChevronDown, ChevronRight, Layers } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { groupOrder, groupTitles, rowsOf, type Group, type Row } from '../../shared/rows.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'

const groupColors: Readonly<Record<Group, string>> = { needs: 'bg-needs', replied: 'bg-replied', working: 'bg-working', idle: 'bg-idle' }

const idleKey = 'cmod-web-ui:idle-open'

export function useVisit() {
  return useMutation({
    mutationFn: ({ id, at }: { readonly id: string; readonly at?: string }) => read(api.sessions[':id'].visit.$post({ param: { id }, json: at === undefined ? {} : { at } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}

function SessionRow({ row, isSelected }: { readonly row: Row; readonly isSelected: boolean }) {
  return (
    <Link
      to="/sessions/$id"
      params={{ id: row.session.id }}
      data-session={row.session.id}
      className={cn('group flex flex-col gap-0.5 rounded-lg px-3 py-2 transition-colors hover:bg-hover', isSelected && 'bg-hover')}
    >
      <div className="flex items-center gap-2">
        <span className={cn('size-2 shrink-0 rounded-full', groupColors[row.group], row.group === 'working' && 'animate-pulse')} />
        <span className={cn('min-w-0 truncate', row.isUnread ? 'font-semibold text-fg' : 'text-fg')}>{row.session.title}</span>
        <span className="min-w-0 shrink truncate text-xs text-faint">{row.project}</span>
        <span className="ml-auto shrink-0 text-xs text-faint tabular-nums">{ago(row.at)}</span>
      </div>
      <div className={cn('truncate pl-4 text-[13px]', row.group === 'needs' ? 'text-needs' : 'text-muted')}>{row.reason.split('\n')[0]}</div>
    </Link>
  )
}

export function SessionsScreen() {
  const sessions = useQuery(queries.sessions())
  const params = useParams({ strict: false }) as { readonly id?: string }
  const navigate = useNavigate()
  const visit = useVisit()
  const [isIdleOpen, setIdleOpen] = useState(() => localStorage.getItem(idleKey) === '1')
  const rows = useMemo(() => rowsOf(sessions.data ?? []), [sessions.data])
  const grouped = useMemo(() => groupOrder.map((group) => ({ group, rows: rows.filter((row) => row.group === group) })), [rows])
  const visible = useMemo(() => grouped.flatMap(({ group, rows: inGroup }) => (group !== 'idle' || isIdleOpen ? inGroup : inGroup.filter((row) => row.session.id === params.id))), [grouped, isIdleOpen, params.id])
  const devices = new Set(rows.map((row) => row.session.device?.name).filter((name) => name !== undefined))

  useEffect(() => localStorage.setItem(idleKey, isIdleOpen ? '1' : '0'), [isIdleOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable=true], [role=dialog]') !== null || event.metaKey || event.ctrlKey || event.altKey) return
      const index = visible.findIndex((row) => row.session.id === params.id)
      const move = (by: number) => {
        const next = visible[Math.min(Math.max(index + by, 0), visible.length - 1)]
        if (next === undefined) return
        void navigate({ to: '/sessions/$id', params: { id: next.session.id } })
        document.querySelector(`[data-session="${next.session.id}"]`)?.scrollIntoView({ block: 'nearest' })
      }
      const current = visible[index]
      if (event.key === 'j' || event.key === 'ArrowDown') move(1)
      else if (event.key === 'k' || event.key === 'ArrowUp') move(-1)
      else if (event.key === 'Enter' && current !== undefined) document.querySelector<HTMLTextAreaElement>('#prompt')?.focus()
      else if (event.key === 'Escape' && params.id !== undefined) void navigate({ to: '/sessions' })
      else if (event.key === 'e' && current !== undefined) visit.mutate({ id: current.session.id })
      else if (event.key === 'u' && current !== undefined) visit.mutate({ id: current.session.id, at: new Date(Date.parse(current.at) - 1000).toISOString() })
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, params.id, navigate, visit])

  return (
    <div className="flex min-h-0 flex-1">
      <section className={cn('flex min-h-0 w-full flex-col border-line md:w-[400px] md:shrink-0 md:border-r', params.id !== undefined && 'hidden md:flex')}>
        <Header>
          <h1 className="font-semibold">Sessions</h1>
          <span className="text-faint">{rows.length}</span>
          {devices.size > 1 && <span className="truncate text-xs text-faint">on {[...devices].join(', ')}</span>}
        </Header>
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {sessions.isPending && <p className="px-3 py-6 text-muted">Reading sessions from cmod…</p>}
          {sessions.isError && <p className="px-3 py-6 text-danger">{sessions.error.message}</p>}
          {sessions.data !== undefined && rows.length === 0 && <p className="px-3 py-6 text-muted">No session runs on any of your devices.</p>}
          {grouped.map(({ group, rows: inGroup }) =>
            inGroup.length === 0 ? null : (
              <div key={group} className="mb-3">
                {group === 'idle' ? (
                  <button type="button" onClick={() => setIdleOpen(!isIdleOpen)} className="flex w-full items-center gap-1 px-3 py-1 text-xs font-medium text-faint hover:text-muted">
                    {isIdleOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                    {groupTitles[group]} <span className="font-normal">{inGroup.length}</span>
                  </button>
                ) : (
                  <div className="px-3 py-1 text-xs font-medium text-faint">
                    {groupTitles[group]} <span className="font-normal">{inGroup.length}</span>
                  </div>
                )}
                {(group !== 'idle' || isIdleOpen ? inGroup : inGroup.filter((row) => row.session.id === params.id)).map((row) => (
                  <SessionRow key={row.session.id} row={row} isSelected={row.session.id === params.id} />
                ))}
              </div>
            ),
          )}
        </div>
        <footer className="hidden shrink-0 gap-3 border-t border-line px-4 py-2 text-xs text-faint md:flex">
          <span>
            <kbd>j</kbd> <kbd>k</kbd> move
          </span>
          <span>
            <kbd>e</kbd> done
          </span>
          <span>
            <kbd>u</kbd> unread
          </span>
          <span>
            <kbd>⌘K</kbd> jump
          </span>
        </footer>
      </section>
      <section className={cn('min-h-0 min-w-0 flex-1 flex-col', params.id === undefined ? 'hidden md:flex' : 'flex')}>
        <Outlet />
      </section>
    </div>
  )
}

export function SessionsEmpty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted">
      <Layers className="size-6 text-faint" />
      <p>Pick a session, or press ⌘K.</p>
    </div>
  )
}
