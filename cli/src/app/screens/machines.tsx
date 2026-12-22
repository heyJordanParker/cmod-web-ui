import { timeLabel } from '@cmodjs/core/references.js'
import * as Dialog from '@radix-ui/react-dialog'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Cpu, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Machine } from '../../shared/schemas.js'
import { Input } from '../components/ui/input.js'
import { SettingsPage } from './settings.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/utils.js'
import { queries, queryClient } from '../lib/query.js'
import { Age } from '../components/time.js'
import { Loading } from '../components/loading.js'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['machines'] })

function Modal({ trigger, title, children, open, onOpenChange }: { readonly trigger: ReactNode; readonly title: string; readonly children: ReactNode; readonly open: boolean; readonly onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed top-[15vh] left-1/2 z-50 flex max-h-[75vh] w-[min(520px,92vw)] -translate-x-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-border bg-popover p-5">
          <Dialog.Title className="font-semibold">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function AddMachine() {
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState('')
  const candidates = useQuery({ ...queries.candidates(), enabled: open })
  const machines = useQuery(queries.machines())
  const add = useMutation({ mutationFn: (target: string) => read(api.machines.$post({ json: { target } })), onSettled: refresh })
  const invite = useMutation({ mutationFn: () => read(api.machines.invite.$post()) })
  const joined = new Set(machines.data?.machines.map((machine) => machine.name.toLowerCase()))
  const adding = new Set(machines.data?.adding.filter((each) => each.error === undefined).map((each) => each.target))
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Add a machine"
      trigger={
        <button type="button" className="flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-[13px] font-medium text-primary-foreground">
          <Plus className="size-3.5" /> Add a machine
        </button>
      }
    >
      <p className="text-[13px] text-muted-foreground">anyhost installs cmod and anyhost on a machine your tailnet reaches over ssh, and joins it. The install takes a few minutes.</p>
      {candidates.isPending && <Loading rows={3} />}
      {candidates.isError && <p className="text-destructive">{candidates.error.message}</p>}
      {add.isError && <p className="text-destructive">{add.error.message}</p>}
      <ul className="flex flex-col">
        {candidates.data?.map((candidate) => (
          <li key={candidate.target} className="flex items-center gap-3 border-b border-border py-2 last:border-0">
            <span className={cn('size-2 rounded-full', candidate.isOnline ? 'bg-working' : 'bg-muted-foreground/70')} />
            <span className="flex-1">{candidate.target}</span>
            <span className="text-xs text-muted-foreground/70">{candidate.os}</span>
            {joined.has(candidate.target.toLowerCase()) ? (
              <span className="text-xs text-muted-foreground/70">Joined</span>
            ) : adding.has(candidate.target) ? (
              <span className="text-xs text-working">Adding…</span>
            ) : (
              <button type="button" disabled={!candidate.isOnline || add.isPending} onClick={() => add.mutate(candidate.target)} className="rounded-md border border-border px-2.5 py-1 text-[13px] hover:bg-accent disabled:opacity-40">
                Add
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (target.trim() !== '') add.mutate(target.trim(), { onSuccess: () => setTarget('') })
        }}
      >
        <Input nativeInput aria-label="ssh address" value={target} onChange={(event) => setTarget(event.target.value)} placeholder="how ssh reaches it: devbox, me@10.0.0.7" className="flex-1 sm:text-[13px]" />
        <button type="submit" disabled={target.trim() === '' || add.isPending} className="rounded-md border border-border px-2.5 py-1 text-[13px] hover:bg-accent disabled:opacity-40">
          Add
        </button>
      </form>
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-[13px] text-muted-foreground">A machine outside your tailnet joins with an invite link.</p>
        {invite.data === undefined ? (
          <button type="button" onClick={() => invite.mutate()} disabled={invite.isPending} className="self-start rounded-md border border-border px-2.5 py-1 text-[13px] hover:bg-accent">
            Make an invite link
          </button>
        ) : (
          <div className="flex flex-col gap-1.5">
            <code className="rounded-md border border-border bg-card p-2 font-mono text-xs break-all">{invite.data.command}</code>
            <span className="text-xs text-muted-foreground/70">Run it on the new machine before {timeLabel(invite.data.expiresAt, { format: 'clock' })}.</span>
            <button type="button" onClick={() => void navigator.clipboard.writeText(invite.data.command)} className="self-start rounded-md border border-border px-2.5 py-1 text-[13px] hover:bg-accent">
              Copy
            </button>
          </div>
        )}
        {invite.isError && <p className="text-destructive">{invite.error.message}</p>}
      </div>
    </Modal>
  )
}

function RemoveMachine({ machine }: { readonly machine: Machine }) {
  const [open, setOpen] = useState(false)
  const remove = useMutation({ mutationFn: () => read(api.machines[':machine'].$delete({ param: { machine: machine.id } })), onSuccess: () => setOpen(false), onSettled: refresh })
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={`Remove ${machine.name}?`}
      trigger={
        <button type="button" className="rounded-md px-2.5 py-1 text-[13px] text-destructive hover:bg-destructive/10">
          Remove
        </button>
      }
    >
      <p className="text-muted-foreground">{machine.name} leaves your relay. Its sessions stop showing on your other machines.</p>
      {remove.isError && <p className="text-destructive">{remove.error.message}</p>}
      <div className="flex justify-end gap-2">
        <Dialog.Close className="rounded-md border border-border px-3 py-1.5 hover:bg-accent">Keep it</Dialog.Close>
        <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className="rounded-md bg-destructive px-3 py-1.5 text-white disabled:opacity-50">
          Remove {machine.name}
        </button>
      </div>
    </Modal>
  )
}

export function MachinesScreen() {
  const machines = useQuery(queries.machines())
  const sessions = useQuery(queries.sessions())
  const counts = new Map<string, number>()
  for (const session of sessions.data ?? []) if (session.device !== undefined) counts.set(session.device.id, (counts.get(session.device.id) ?? 0) + 1)
  return (
    <SettingsPage title="Machines" description="The machines anyhost joined. A session runs on any of them, and moves between them." actions={<AddMachine />}>
      {machines.isPending && <Loading rows={3} />}
      {machines.isError && <p className="text-destructive">{machines.error.message}</p>}
      {machines.data?.adding.map((each) => (
        <div key={each.target} className={cn('rounded-lg border px-4 py-2.5 text-[13px]', each.error === undefined ? 'border-border text-muted-foreground' : 'border-destructive/40 text-destructive')}>
          {each.error === undefined ? `Adding ${each.target}…` : `${each.target} could not join: ${each.error}`}
        </div>
      ))}
      {machines.data?.machines.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
          <Cpu className="size-6 text-muted-foreground/70" />
          No machine joined yet.
        </div>
      )}
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {machines.data?.machines.map((machine) => (
          <li key={machine.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className={cn('size-2 shrink-0 rounded-full', machine.isReached ? 'bg-working' : 'bg-muted-foreground/70')} title={machine.isReached ? 'Reached' : 'Not reached'} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 font-medium">
                {machine.name}
                {machine.isHere && <span className="rounded-full bg-primary/15 px-1.5 text-xs font-normal text-primary">This machine</span>}
              </span>
              <span className="text-xs text-muted-foreground/70">
                {machine.os} {machine.arch} · {machine.isReached ? 'reached' : <>last seen <Age at={machine.seenAt} /></>} · {counts.get(machine.id) ?? 0} running sessions
              </span>
            </div>
            {!machine.isHere && <RemoveMachine machine={machine} />}
          </li>
        ))}
      </ul>
    </SettingsPage>
  )
}
