import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft, Circle, CircleDot, Ellipsis } from 'lucide-react'
import { useEffect } from 'react'
import { plainReferences } from '../../shared/mentions.js'
import { rowOf } from '../../shared/rows.js'
import type { Session } from '../../shared/schemas.js'
import { Header, useVisit } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { sessionRoute } from '../router.js'
import { Conversation } from './conversation.js'

const baseName = (path: string) => path.split('/').filter((part) => part !== '').at(-1) ?? path

const itemClass = 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-accent'

function SessionMenu({ session, canMove }: { readonly session: Session; readonly canMove: boolean }) {
  const machines = useQuery({ ...queries.machines(), enabled: canMove })
  const visit = useVisit()
  const move = useMutation({
    mutationFn: (machine: string) => read(api.machines[':machine'].move.$post({ param: { machine }, json: { session: session.id } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
  const row = rowOf(session)
  const others = (machines.data?.machines ?? []).filter((machine) => machine.isReached && machine.id !== session.device?.id)
  return (
    <div className="flex shrink-0 items-center gap-2">
      {move.isPending && <span className="text-xs text-muted-foreground">Moving…</span>}
      {move.data !== undefined && <span className={move.data.step === 'failed' ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>{move.data.line}</span>}
      {move.isError && <span className="max-w-64 truncate text-xs text-destructive">{move.error.message}</span>}
      <Menu.Root>
        <Menu.Trigger className="rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Session actions">
          <Ellipsis className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={6} className="z-50 min-w-52 rounded-xl border border-border bg-card p-1 shadow-xl">
            {row.isUnread ? (
              <Menu.Item onSelect={() => visit.mutate({ id: session.id })} className={itemClass}>
                <Circle className="size-4 text-muted-foreground" /> Mark as read
              </Menu.Item>
            ) : (
              <Menu.Item onSelect={() => visit.mutate({ id: session.id, at: new Date(Date.parse(row.at) - 1000).toISOString() })} className={itemClass}>
                <CircleDot className="size-4 text-muted-foreground" /> Mark as unread
              </Menu.Item>
            )}
            {others.length > 0 && (
              <>
                <Menu.Separator className="my-1 h-px bg-border" />
                <Menu.Label className="px-2.5 py-1 text-xs text-muted-foreground/70">Move to</Menu.Label>
                {others.map((machine) => (
                  <Menu.Item key={machine.id} onSelect={() => move.mutate(machine.id)} className={itemClass}>
                    <ArrowRightLeft className="size-4 text-muted-foreground" /> {machine.name}
                  </Menu.Item>
                ))}
              </>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </div>
  )
}

export function SessionScreen() {
  const { id } = sessionRoute.useParams()
  const sessions = useQuery(queries.sessions())
  const meta = useQuery(queries.meta())
  const listed = sessions.data?.find((session) => session.id === id)
  const fetched = useQuery({ ...queries.session(id), enabled: sessions.isSuccess && listed === undefined })
  const session = listed ?? fetched.data
  const visit = useVisit()
  const isUnread = session !== undefined && rowOf(session).isUnread

  useEffect(() => {
    if (isUnread && document.visibilityState === 'visible') visit.mutate({ id })
  }, [id, isUnread])

  if (session === undefined)
    return (
      <div className="flex flex-1 flex-col">
        <Header>{null}</Header>
        <div className="flex flex-1 items-center justify-center text-muted-foreground">{fetched.isError ? fetched.error.message : 'Reading the session…'}</div>
      </div>
    )
  const facts = [baseName(session.project || session.cwd), session.device?.name, session.model, session.contextPercent === undefined ? undefined : `${Math.round(session.contextPercent)}% context`].filter((fact) => fact !== undefined && fact !== '')
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header actions={<SessionMenu session={session} canMove={meta.data?.sections.includes('machines') === true} />}>
        <div className="flex min-w-0 flex-col md:flex-row md:items-baseline md:gap-3">
          <h1 className="truncate font-medium">{plainReferences(session.title, sessions.data ?? []) || 'Untitled session'}</h1>
          <span className="truncate text-xs text-muted-foreground/70">{facts.join(' · ')}</span>
        </div>
        {!session.isRunning && <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">Ended</span>}
      </Header>
      <Conversation session={session} />
    </div>
  )
}
