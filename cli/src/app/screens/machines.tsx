import { timeLabel } from '@cmodjs/core/references.js'
import { useAddMachine, useCandidates, useInviteMachine, useMachines, useRemoveMachine, useTelemetry } from '../data/machines.js'
import { useMeta } from '../data/settings.js'
import { MachineGraphs } from '../components/machine-graphs.js'
import { Header } from '../features/shell/header.js'
import { ranges, withTelemetry, type Measured, type Range } from '../../shared/telemetry.js'
import { useServerSessions } from '../data/sessions.js'
import { Cpu, Plus } from 'lucide-react'
import { useState, type ReactElement, type ReactNode } from 'react'
import type { Machine } from '../../shared/schemas.js'
import { Dialog, DialogClose, DialogPopup, DialogTitle, DialogTrigger } from '../components/ui/dialog.js'
import { Input } from '../components/ui/input.js'
import { cn } from '../lib/utils.js'
import { Age } from '../components/time.js'
import { Loading } from '../components/loading.js'

function Modal({ trigger, title, children, open, onOpenChange }: { readonly trigger: ReactElement; readonly title: string; readonly children: ReactNode; readonly open: boolean; readonly onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogPopup variant="solid" showCloseButton={false} bottomStickOnMobile={false} className="fixed top-[15vh] left-1/2 max-h-[75vh] w-[min(520px,92vw)] -translate-x-1/2 gap-4 overflow-y-auto p-5">
        <DialogTitle className="text-sm">{title}</DialogTitle>
        {children}
      </DialogPopup>
    </Dialog>
  )
}

function AddMachine() {
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState('')
  const candidates = useCandidates(open)
  const machines = useMachines()
  const add = useAddMachine()
  const invite = useInviteMachine()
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
  const remove = useRemoveMachine(machine.id, () => setOpen(false))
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
        <DialogClose className="rounded-md border border-border px-3 py-1.5 hover:bg-accent">Keep it</DialogClose>
        <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className="rounded-md bg-destructive px-3 py-1.5 text-white disabled:opacity-50">
          Remove {machine.name}
        </button>
      </div>
    </Modal>
  )
}

/** The Subagents running on one machine. Each opens in v2 of this app, which serves Infinity's sessions. */
function Subagents({ subagents }: { readonly subagents: Measured['subagents'] }) {
  const meta = useMeta()
  const row = 'flex items-center gap-2 rounded-control px-2 py-1 text-[13px]'
  return (
    <ul className="flex flex-col">
      {subagents.map((subagent) => {
        const words = (
          <>
            <span className={cn('size-1.5 shrink-0 rounded-full', subagent.isBusy ? 'bg-working' : 'bg-muted-foreground/70')} />
            <span className="truncate">{subagent.name}</span>
            <span className="ml-auto text-xs text-muted-foreground/70">{subagent.isBusy ? 'Working' : 'Waiting'} · {subagent.adapter}</span>
          </>
        )
        return (
          <li key={subagent.id}>
            {meta.data?.v2 === true ? (
              <a href={`${location.protocol}//${location.hostname}:47381/sessions/${subagent.id}`} className={cn(row, 'hover:bg-accent')}>
                {words}
              </a>
            ) : (
              <span className={row}>{words}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function MachinesScreen() {
  const machines = useMachines()
  const telemetry = useTelemetry()
  const sessions = useServerSessions()
  const [range, setRange] = useState<Range>('1h')
  const counts = new Map<string, number>()
  for (const session of sessions.data ?? []) if (session.device !== undefined) counts.set(session.device.id, (counts.get(session.device.id) ?? 0) + 1)
  const shown = withTelemetry(machines.data?.machines ?? [], telemetry.data?.readings ?? [], telemetry.data?.subagents ?? [])
  return (
    <div className="flex h-full flex-col">
      <Header actions={<AddMachine />}>
        <h1 className="font-semibold">Machines</h1>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-6">
          {telemetry.data?.isMeasured === true && (
            <div className="flex gap-1 self-end" role="group" aria-label="Time range">
              {(Object.keys(ranges) as Range[]).map((each) => (
                <button key={each} type="button" aria-pressed={each === range} onClick={() => setRange(each)} className={cn('rounded-control px-2.5 py-1 text-xs', each === range ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent')}>
                  {each}
                </button>
              ))}
            </div>
          )}
          {telemetry.isError && <p className="text-[13px] text-muted-foreground">{telemetry.error.message}</p>}
          {machines.isPending && <Loading rows={3} />}
          {machines.isError && <p className="text-destructive">{machines.error.message}</p>}
          {machines.data?.adding.map((each) => (
            <div key={each.target} className={cn('rounded-lg border px-4 py-2.5 text-[13px]', each.error === undefined ? 'border-border text-muted-foreground' : 'border-destructive/40 text-destructive')}>
              {each.error === undefined ? `Adding ${each.target}…` : `${each.target} could not join: ${each.error}`}
            </div>
          ))}
          {machines.data !== undefined && shown.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
              <Cpu className="size-6 text-muted-foreground/70" />
              No machine joined yet.
            </div>
          )}
          <ul className="flex flex-col gap-3">
            {shown.map(({ name, machine, readings, subagents }) => (
              <li key={machine?.id ?? name} className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={cn('size-2 shrink-0 rounded-full', (machine?.isReached ?? readings?.status !== 'offline') ? 'bg-working' : 'bg-muted-foreground/70')} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-2 font-medium">
                      {name}
                      {machine?.isHere === true && <span className="rounded-full bg-primary/15 px-1.5 text-xs font-normal text-primary">This machine</span>}
                    </span>
                    {machine !== undefined && (
                      <span className="text-xs text-muted-foreground/70">
                        {machine.os} {machine.arch} · {machine.isReached ? 'reached' : <>last seen <Age at={machine.seenAt} /></>} · {counts.get(machine.id) ?? 0} running sessions
                      </span>
                    )}
                  </div>
                  {machine !== undefined && !machine.isHere && <RemoveMachine machine={machine} />}
                </div>
                {readings !== undefined && <MachineGraphs readings={readings} range={range} />}
                {readings !== undefined && subagents.length > 0 && <Subagents subagents={subagents} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
