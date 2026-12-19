import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft, Circle, CircleDot } from 'lucide-react'
import { rowOf } from '../../shared/rows.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import type { Action } from './ui/context-menu.js'

export function useVisit() {
  return useMutation({
    mutationFn: ({ id, at }: { readonly id: string; readonly at?: string }) => read(api.sessions[':id'].visit.$post({ param: { id }, json: at === undefined ? {} : { at } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}

export function useSessionItems(id: string, canMove: boolean): { readonly items: Action[]; readonly move: ReturnType<typeof useMoveSession> } {
  const sessions = useQuery(queries.sessions())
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}

