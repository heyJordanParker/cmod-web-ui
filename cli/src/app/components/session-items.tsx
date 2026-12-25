import { readAgain } from '../lib/lists.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft, Circle, CircleDot } from 'lucide-react'
import { rowOf } from '../../shared/rows.js'
import { isPerson } from '../lib/account.js'
import { api, read } from '../lib/api.js'
import type { Agents } from '../../shared/agents.js'
import { eachRow, withFields } from '../../shared/early.js'
import type { Session } from '../../shared/schemas.js'
import { change, useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import type { Action } from './ui/context-menu.js'

/** Sets when the person last read a session. Only a press they made says so when it is refused. */
async function visit(id: string, at: string, isPressed: boolean): Promise<unknown> {
  if (!isPressed && !isPerson()) return
  return change({
    lane: id,
    draws: [
      { key: queries.sessions().queryKey, isExact: true, draw: (sessions: readonly Session[]) => eachRow(sessions, (session) => (session.id === id ? withFields(session, { visitedAt: at }) : session)) },
      { key: queries.agents().queryKey, isExact: true, draw: (listed: Agents) => withFields(listed, { agents: eachRow(listed.agents, (agent) => (agent.id === id ? withFields(agent, { isUnread: agent.at > at }) : agent)) as Agents['agents'] }) },
    ],
    ...(isPressed && { refused: 'Read mark not changed' }),
    send: () => read(api.sessions[':id'].visit.$post({ param: { id }, json: { at, isPressed } })),
  })
}

export function useVisit() {
  return useMutation({ mutationFn: ({ id, at = new Date().toISOString(), isPressed = true }: { readonly id: string; readonly at?: string; readonly isPressed?: boolean }) => visit(id, at, isPressed) })
}

export function useSessionItems(id: string, canMove: boolean): { readonly items: Action[]; readonly move: ReturnType<typeof useMoveSession> } {
  const sessions = useShown(queries.sessions())
  const machines = useQuery({ ...queries.machines(), enabled: canMove })
  const visit = useVisit()
  const move = useMoveSession(id)
  const session = sessions.data?.find((each) => each.id === id)
  if (session === undefined) return { items: [], move }
  const row = rowOf(session)
  const others = canMove ? (machines.data?.machines ?? []).filter((machine) => machine.isReached && machine.id !== session.device?.id) : []
  return {
    move,
    items: [
      row.isUnread ? { label: 'Mark as read', icon: <Circle />, onSelect: () => visit.mutate({ id }) } : { label: 'Mark as unread', icon: <CircleDot />, onSelect: () => visit.mutate({ id, at: new Date(Date.parse(row.at) - 1000).toISOString() }) },
      ...(others.length > 0 ? [{ label: 'Move to', icon: <ArrowRightLeft />, items: others.map((machine) => ({ label: machine.name, onSelect: () => move.mutate(machine.id) })) }] : []),
    ],
  }
}

function useMoveSession(id: string) {
  return useMutation({
    mutationFn: (machine: string) => read(api.machines[':machine'].move.$post({ param: { machine }, json: { session: id } })),
    onSettled: () => readAgain(['sessions']),
  })
}

