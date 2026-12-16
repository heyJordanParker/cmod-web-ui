import * as Dialog from '@radix-ui/react-dialog'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Cpu, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Machine } from '../../shared/schemas.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['machines'] })

function Modal({ trigger, title, children, open, onOpenChange }: { readonly trigger: ReactNode; readonly title: string; readonly children: ReactNode; readonly open: boolean; readonly onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed top-[15vh] left-1/2 z-50 flex max-h-[75vh] w-[min(520px,92vw)] -translate-x-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-line bg-raised p-5">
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
        <button type="button" className="flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-fg">
          <Plus className="size-3.5" /> Add a machine
        </button>
      }
    >
      <p className="text-[13px] text-muted">anyhost installs cmod and anyhost on a machine your tailnet reaches over ssh, and joins it. The install takes a few minutes.</p>
      {candidates.isPending && <p className="text-muted">Reading your tailnet…</p>}
      {candidates.isError && <p className="text-danger">{candidates.error.message}</p>}
      {add.isError && <p className="text-danger">{add.error.message}</p>}
      <ul className="flex flex-col">
        {candidates.data?.map((candidate) => (
          <li key={candidate.target} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
            <span className={cn('size-2 rounded-full', candidate.isOnline ? 'bg-working' : 'bg-faint')} />
            <span className="flex-1">{candidate.target}</span>
            <span className="text-xs text-faint">{candidate.os}</span>
            {joined.has(candidate.target.toLowerCase()) ? (
              <span className="text-xs text-faint">Joined</span>
            ) : adding.has(candidate.target) ? (
              <span className="text-xs text-working">Adding…</span>
            ) : (
              <button type="button" disabled={!candidate.isOnline || add.isPending} onClick={() => add.mutate(candidate.target)} className="rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover disabled:opacity-40">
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
        <input value={target} onChange={(event) => setTarget(event.target.value)} placeholder="how ssh reaches it: devbox, me@10.0.0.7" className="flex-1 rounded-md border border-line bg-panel px-2.5 py-1.5 text-[13px] focus:border-accent focus:outline-none" />
        <button type="submit" disabled={target.trim() === '' || add.isPending} className="rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover disabled:opacity-40">
          Add
        </button>
      </form>
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <p className="text-[13px] text-muted">A machine outside your tailnet joins with an invite link.</p>
        {invite.data === undefined ? (
          <button type="button" onClick={() => invite.mutate()} disabled={invite.isPending} className="self-start rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover">
            Make an invite link
          </button>
        ) : (
          <div className="flex flex-col gap-1.5">
            <code className="rounded-md border border-line bg-panel p-2 font-mono text-xs break-all">{invite.data.command}</code>
            <span className="text-xs text-faint">Run it on the new machine before {new Date(invite.data.expiresAt).toLocaleString()}.</span>
            <button type="button" onClick={() => void navigator.clipboard.writeText(invite.data.command)} className="self-start rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover">
              Copy
            </button>
          </div>
        )}
        {invite.isError && <p className="text-danger">{invite.error.message}</p>}
      </div>
    </Modal>
  )
}

function NewSession({ machine }: { readonly machine: Machine }) {
  const [open, setOpen] = useState(false)
  const [folder, setFolder] = useState('')
  const [prompt, setPrompt] = useState('')
  const navigate = useNavigate()
  const start = useMutation({
    mutationFn: () => read(api.machines[':machine'].sessions.$post({ param: { machine: machine.id }, json: { folder, prompt } })),
    onSuccess: (started) => {
      setOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['sessions'] })
      void navigate({ to: '/sessions/$id', params: { id: started.session } })
    },
  })
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={`New session on ${machine.name}`}
      trigger={
        <button type="button" disabled={!machine.isReached} className="rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover disabled:opacity-40">
          New session
        </button>
      }
    >
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Folder</span>
        <input value={folder} onChange={(event) => setFolder(event.target.value)} placeholder="/Users/jordan/Developer/cmod" className="rounded-md border border-line bg-panel px-2.5 py-1.5 focus:border-accent focus:outline-none" />
        <span className="text-xs text-faint">On another machine, anyhost uses that machine's clone of the folder's repository.</span>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Prompt</span>
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={3} className="rounded-md border border-line bg-panel px-2.5 py-1.5 focus:border-accent focus:outline-none" />
      </label>
      {start.isError && <p className="text-danger">{start.error.message}</p>}
      <button type="button" disabled={folder.trim() === '' || start.isPending} onClick={() => start.mutate()} className="self-end rounded-md bg-accent px-3 py-1.5 text-accent-fg disabled:opacity-40">
        {start.isPending ? 'Starting…' : 'Start'}
      </button>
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
        <button type="button" className="rounded-md px-2.5 py-1 text-[13px] text-danger hover:bg-danger/10">
          Remove
        </button>
      }
    >
      <p className="text-muted">{machine.name} leaves your relay. Its sessions stop showing on your other machines.</p>
      {remove.isError && <p className="text-danger">{remove.error.message}</p>}
      <div className="flex justify-end gap-2">
        <Dialog.Close className="rounded-md border border-line px-3 py-1.5 hover:bg-hover">Keep it</Dialog.Close>
        <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className="rounded-md bg-danger px-3 py-1.5 text-white disabled:opacity-50">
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
    <div className="flex min-h-0 flex-1 flex-col">
      <Header actions={<AddMachine />}>
        <h1 className="font-semibold">Machines</h1>
        <span className="text-faint">{machines.data?.machines.length}</span>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-4">
          {machines.isPending && <p className="text-muted">Reading your machines…</p>}
          {machines.isError && <p className="text-danger">{machines.error.message}</p>}
          {machines.data?.adding.map((each) => (
            <div key={each.target} className={cn('rounded-lg border px-4 py-2.5 text-[13px]', each.error === undefined ? 'border-line text-muted' : 'border-danger/40 text-danger')}>
              {each.error === undefined ? `Adding ${each.target}…` : `${each.target} could not join: ${each.error}`}
            </div>
          ))}
          {machines.data?.machines.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted">
              <Cpu className="size-6 text-faint" />
              No machine joined yet.
            </div>
          )}
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-panel">
            {machines.data?.machines.map((machine) => (
              <li key={machine.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className={cn('size-2 shrink-0 rounded-full', machine.isReached ? 'bg-working' : 'bg-faint')} title={machine.isReached ? 'Reached' : 'Not reached'} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 font-medium">
                    {machine.name}
                    {machine.isHere && <span className="rounded-full bg-accent/15 px-1.5 text-xs font-normal text-accent">This machine</span>}
                  </span>
                  <span className="text-xs text-faint">
                    {machine.os} {machine.arch} · {machine.isReached ? 'reached' : `last seen ${ago(machine.seenAt)} ago`} · {counts.get(machine.id) ?? 0} running sessions
                  </span>
                </div>
                <NewSession machine={machine} />
                {!machine.isHere && <RemoveMachine machine={machine} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
