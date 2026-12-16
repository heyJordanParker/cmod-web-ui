import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useEffect } from 'react'
import type { Section } from '../../server/mods.js'
import { rowOf } from '../../shared/rows.js'
import { MenuButton } from '../components/shell.js'
import { PartView } from '../drawn/part.js'
import { cn } from '../lib/cn.js'
import { onOpen } from '../lib/events.js'
import { queries } from '../lib/query.js'
import { sessionRoute } from '../router.js'
import { Conversation } from './conversation.js'
import { History } from './history.js'
import { MoveSession } from './move.js'
import { useVisit } from './sessions.js'

const replacedBy: Readonly<Record<string, Section>> = { 'anyhost/machines': 'machines', 'oneclaude/accounts': 'usage' }

const conversationTab = 'conversation'

const historyTab = 'history'

const groupText: Readonly<Record<string, string>> = { needs: 'text-needs', replied: 'text-replied', working: 'text-working', idle: 'text-faint' }

export function SessionScreen() {
  const { id } = sessionRoute.useParams()
  const { tab = conversationTab, at } = sessionRoute.useSearch()
  const navigate = useNavigate()
  const sessions = useQuery(queries.sessions())
  const listed = sessions.data?.find((session) => session.id === id)
  const fetched = useQuery({ ...queries.session(id), enabled: sessions.isSuccess && listed === undefined })
  const session = listed ?? fetched.data
  const parts = useQuery({ ...queries.parts(id), enabled: session?.isRunning === true })
  const meta = useQuery(queries.meta())
  const sections = new Set(meta.data?.sections ?? [])
  const isReplaced = (part: { readonly mod: string; readonly id: string }) => {
    const section = replacedBy[`${part.mod}/${part.id}`]
    return section !== undefined && sections.has(section)
  }
  const visit = useVisit()
  const row = session === undefined ? undefined : rowOf(session)
  const isUnread = row?.isUnread === true

  useEffect(
    () =>
      onOpen((event) => {
        if (event.place !== id || event.isAsked !== true || event.mod === undefined || event.id === undefined) return
        if (event.mod === 'cmod' && event.id === 'settings') void navigate({ to: '/settings' })
        else void navigate({ to: '/sessions/$id', params: { id }, search: { tab: event.mod === 'cmod' && event.id === 'history' ? historyTab : `${event.mod}/${event.id}` } })
      }),
    [id, navigate],
  )

  useEffect(() => {
    if (isUnread && tab === conversationTab && document.visibilityState === 'visible') visit.mutate({ id })
  }, [id, isUnread, tab])

  const tabs = [
    { key: conversationTab, label: 'Conversation' },
    { key: historyTab, label: 'History' },
    ...(parts.data?.views ?? []).filter((part) => !isReplaced(part)).map((part) => ({ key: `${part.mod}/${part.id}`, label: part.title })),
    ...(parts.data?.pages ?? []).map((part) => ({ key: `${part.mod}/${part.id}`, label: part.title })),
  ]
  const shownPart = [...(parts.data?.views ?? []), ...(parts.data?.pages ?? [])].find((part) => `${part.mod}/${part.id}` === tab)

  if (session === undefined)
    return (
      <div className="flex flex-1 items-center justify-center text-muted">
        {fetched.isError ? fetched.error.message : sessions.isError ? sessions.error.message : 'Reading the session…'}
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-col gap-1 border-b border-line px-4 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex h-10 items-center gap-2">
          <MenuButton />
          <Link to="/sessions" className="-ml-1 flex items-center rounded-md p-1 text-muted hover:bg-hover md:hidden" aria-label="Back to sessions">
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="min-w-0 truncate font-semibold">{session.title}</h1>
          {row !== undefined && <span className={cn('shrink-0 text-xs', groupText[row.group])}>{row.group === 'idle' ? 'Idle' : row.group === 'working' ? 'Working' : row.group === 'needs' ? 'Needs you' : 'Replied'}</span>}
          <span className="ml-auto hidden shrink-0 gap-3 text-xs text-faint sm:flex">
            <span className="truncate">{row?.project}</span>
            {session.device !== undefined && <span>{session.device.name}</span>}
            {session.model !== '' && <span>{session.model.replace(/^claude-/, '')}</span>}
            {session.contextPercent !== undefined && <span>{Math.round(session.contextPercent)}% context</span>}
          </span>
          {sections.has('machines') && <MoveSession session={session} />}
        </div>
        <nav className="-mb-px flex gap-1 overflow-x-auto" role="tablist">
          {tabs.map((each) => (
            <button
              key={each.key}
              type="button"
              role="tab"
              aria-selected={each.key === tab}
              onClick={() => void navigate({ to: '/sessions/$id', params: { id }, search: each.key === conversationTab ? {} : { tab: each.key } })}
              className={cn('shrink-0 border-b-2 px-2.5 py-2 text-[13px] whitespace-nowrap transition-colors', each.key === tab ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg')}
            >
              {each.label}
            </button>
          ))}
        </nav>
      </header>
      {parts.isError && <p className="shrink-0 border-b border-line bg-panel px-4 py-1.5 text-xs text-muted">{parts.error.message}</p>}
      {tab === conversationTab && <Conversation key={id} session={session} markedAt={at} />}
      {tab === historyTab && <History session={id} />}
      {shownPart !== undefined && <PartView key={`${id}/${tab}`} place={id} part={shownPart} />}
      {tab !== conversationTab && tab !== historyTab && shownPart === undefined && parts.isSuccess && <div className="flex flex-1 items-center justify-center text-muted">This session no longer shows that view.</div>}
    </div>
  )
}
