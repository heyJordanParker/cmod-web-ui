import { AgentTile } from '../components/agent-look.js'
import { Ellipsis } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { plainOf } from '../lib/text.js'
import { projectNameOf, rowOf } from '../../shared/rows.js'
import type { Session } from '../../shared/schemas.js'
import { Header } from '../components/shell.js'
import { useSessionItems, useVisit } from '../components/session-items.js'
import { ContextMenu, MenuActions } from '../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { sessionRoute } from '../router.js'
import { Conversation } from './conversation.js'
import { Loading } from '../components/loading.js'

function SessionMenu({ session, canMove }: { readonly session: Session; readonly canMove: boolean }) {
  const { items, move } = useSessionItems(session.id, canMove)
  return (
    <div className="flex shrink-0 items-center gap-2">
      {move.isPending && <span className="text-xs text-muted-foreground">Moving…</span>}
      {move.data !== undefined && <span className={move.data.step === 'failed' ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>{move.data.line}</span>}
      {move.isError && <span className="max-w-64 truncate text-xs text-destructive">{move.error.message}</span>}
      <DropdownMenu>
        <DropdownMenuTrigger render={<button type="button" className="rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Session actions" />}>
          <Ellipsis className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuActions items={items} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function SessionScreen() {
  const { id } = sessionRoute.useParams()
  const { at } = sessionRoute.useSearch()
  const sessions = useShown(queries.sessions())
  const meta = useShown(queries.meta())
  const listed = sessions.data?.find((session) => session.id === id)
  const fetched = useShown({ ...queries.session(id), enabled: sessions.isSuccess && listed === undefined })
  const session = listed ?? fetched.data
  const visit = useVisit()
  const { items } = useSessionItems(id, meta.data?.sections.includes('machines') === true)
  const isUnread = session !== undefined && rowOf(session).isUnread

  const reply = `${id} ${session?.lastTurn?.at ?? ''}`
  const read = useRef('')
  /** An open session reads each reply once, so one marked unread, or whose read was refused, stays unread. */
  useEffect(() => {
    if (!isUnread || read.current === reply || document.visibilityState !== 'visible') return
    read.current = reply
    visit.mutate({ id, isPressed: false })
  }, [reply, isUnread])

  if (session === undefined)
    return (
      <div className="flex flex-1 flex-col">
        <Header>{null}</Header>
        {fetched.isError ? <div className="flex flex-1 items-center justify-center text-muted-foreground">{fetched.error.message}</div> : <Loading shape="posts" className="mx-auto max-w-3xl py-8" />}
      </div>
    )
  const facts = [projectNameOf(session), session.device?.name, session.model, session.contextPercent === undefined ? undefined : `${Math.round(session.contextPercent)}% context`].filter((fact) => fact !== undefined && fact !== '')
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header actions={<SessionMenu session={session} canMove={meta.data?.sections.includes('machines') === true} />}>
        <ContextMenu items={items}>
        <div className="flex min-w-0 items-center gap-2">
        <AgentTile id={session.id} size="small" />
        <div className="flex min-w-0 flex-col md:flex-row md:items-baseline md:gap-3">
          <h1 className="truncate font-medium">{plainOf(session.title, sessions.data ?? []) || 'Untitled session'}</h1>
          <span className="truncate text-xs text-muted-foreground/70">{facts.join(' · ')}</span>
        </div>
        </div>
        </ContextMenu>
        {!session.isRunning && <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">Ended</span>}
      </Header>
      <Conversation key={`${session.id} ${at ?? ''}`} session={session} />
    </div>
  )
}
