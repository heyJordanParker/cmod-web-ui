import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRightLeft } from 'lucide-react'
import type { Session } from '../../shared/schemas.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'

export function MoveSession({ session }: { readonly session: Session }) {
  const machines = useQuery(queries.machines())
  const move = useMutation({
    mutationFn: (machine: string) => read(api.machines[':machine'].move.$post({ param: { machine }, json: { session: session.id } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
  const others = (machines.data?.machines ?? []).filter((machine) => machine.isReached && machine.id !== session.device?.id)
  if (others.length === 0) return null
  return (
    <Menu.Root>
      <Menu.Trigger className="flex shrink-0 items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-xs text-muted hover:text-fg" title={move.data === undefined ? 'Move this session to another machine' : move.data.line}>
        <ArrowRightLeft className="size-3.5" />
        {move.isPending ? 'Moving…' : move.data?.step === 'failed' ? 'Move failed' : 'Move'}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className="z-50 min-w-48 rounded-lg border border-line bg-raised p-1 shadow-xl">
          <Menu.Label className="px-2 py-1 text-xs text-faint">Move to</Menu.Label>
          {others.map((machine) => (
            <Menu.Item key={machine.id} onSelect={() => move.mutate(machine.id)} className="cursor-pointer rounded-md px-2 py-1.5 text-[13px] outline-none data-[highlighted]:bg-hover">
              {machine.name}
            </Menu.Item>
          ))}
          {move.isError && <p className="max-w-64 px-2 py-1 text-xs text-danger">{move.error.message}</p>}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
