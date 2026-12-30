import { ArrowRightLeft, Circle, CircleDot } from 'lucide-react'
import { rowOf } from '../../shared/rows.js'
import { useMachines, useMoveSession } from '../data/machines.js'
import { useSessions, useVisit } from '../data/sessions.js'
import type { Action } from './ui/context-menu.js'

export function useSessionItems(id: string, canMove: boolean): { readonly items: Action[]; readonly move: ReturnType<typeof useMoveSession> } {
  const sessions = useSessions()
  const machines = useMachines(canMove)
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
