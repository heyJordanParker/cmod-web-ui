import * as Dialog from '@radix-ui/react-dialog'
import { useMutation } from '@tanstack/react-query'
import { Link, Outlet, useNavigate, useParams } from '@tanstack/react-router'
import { Bell, BookOpen, Bot, ChevronLeft, ChevronRight, Cpu, Drama, LogOut, Puzzle, ScrollText } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { OptionSpec } from '../../shared/schemas.js'
import { OverList } from '../components/over-list.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Input } from '../components/ui/input.js'
import { Switch } from '../components/ui/switch.js'
import { signOut, useIsGuest } from '../lib/account.js'
import { api, read } from '../lib/api.js'
import { allowNotifications, notificationState } from '../lib/notifications.js'
import { cn } from '../lib/utils.js'
import { eachRow, withFields } from '../../shared/early.js'
import type { ModRow } from '../../server/mods.js'
import { change, useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { Loading } from '../components/loading.js'

type ModName = Parameters<typeof api.mods[':name']['on']['$post']>[0]['param']['name']

const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['meta'] }), queryClient.invalidateQueries({ queryKey: ['options'] })])

const sections = [
  { to: '/settings/mods', label: 'Mods', icon: Puzzle, needs: undefined },
  { to: '/settings/agents', label: 'Agents', icon: Bot, needs: undefined },
  { to: '/settings/skills', label: 'Skills', icon: BookOpen, needs: undefined },
  { to: '/settings/machines', label: 'Machines', icon: Cpu, needs: 'machines' },
  { to: '/settings/roles', label: 'Roles', icon: Drama, needs: undefined },
  { to: '/settings/notifications', label: 'Notifications', icon: Bell, needs: undefined },
  { to: '/settings/log', label: 'Log', icon: ScrollText, needs: undefined },
] as const

export function SettingsLayout() {
  const meta = useShown(queries.meta())
  const on = new Set<string>(meta.data?.sections ?? [])
  const isGuest = useIsGuest()
  const leave = useMutation({ mutationFn: signOut })
  const shown = sections.filter((section) => section.needs === undefined || on.has(section.needs))
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-semibold">Settings</h1>
      </Header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-3 py-2 md:w-52 md:flex-col md:border-r md:border-b-0 md:py-3">
          {shown.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex shrink-0 items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
          {!isGuest && (
            <button type="button" onClick={() => leave.mutate()} className="flex shrink-0 items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
              <LogOut className="size-4" />
              Sign out
            </button>
          )}
          {leave.isError && <p className="px-2.5 text-xs text-destructive">{leave.error.message}</p>}
        </nav>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export function SettingsPage({ title, description, actions, children }: { readonly title: ReactNode; readonly description?: ReactNode; readonly actions?: ReactNode; readonly children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {description !== undefined && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  )
}

const notificationsAre = {
  default: 'Off in this browser.',
  granted: "On in this browser. Its own settings for this page turn them off.",
  denied: "This browser blocks them. Its own settings for this page allow them again.",
  unsupported: 'This browser has no notifications.',
} as const

export function NotificationsScreen() {
  const permission = useSyncExternalStore(notificationState.subscribe, notificationState.get)
  return (
    <SettingsPage title="Notifications" description="A session that needs you and a snoozed thread that comes back can notify you.">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <span className="flex-1">{notificationsAre[permission]}</span>
        {permission === 'default' && <Button onClick={() => void allowNotifications()}>Turn on notifications</Button>}
      </div>
    </SettingsPage>
  )
}

export function ModsScreen() {
  const { mod } = useParams({ strict: false })
  return <OverList open={mod} list={(start) => <ModsList onOpen={start} />} page={(shown, start) => <ModSettings mod={shown} onClose={() => start(undefined)} />} />
}

function ModsList({ onOpen }: { readonly onOpen: (mod: string) => void }) {
  const meta = useShown(queries.meta())
  return (
    <SettingsPage title="Mods" description="Our mods installed on this computer. Each one adds to Claude Code, and to this app while it is on.">
      {meta.isPending && <Loading />}
      {meta.isError && <p className="text-destructive">{meta.error.message}</p>}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {meta.data?.mods.map((each) => (
          <li key={each.name}>
            <Link to="/settings/mods/$mod" params={{ mod: each.name }} onClick={() => onOpen(each.name)} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
              <span className={cn('size-2 shrink-0 rounded-full', each.isOn ? 'bg-working' : 'bg-muted-foreground/70')} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{each.name}</span>
                <span className="truncate text-[13px] text-muted-foreground">{each.description}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums">{each.version}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
            </Link>
          </li>
        ))}
      </ul>
    </SettingsPage>
  )
}

function OptionRow({ mod, name, spec, value }: { readonly mod: ModName; readonly name: string; readonly spec: OptionSpec; readonly value: unknown }) {
  const shown = value === undefined ? (spec.default === undefined ? '' : String(spec.default)) : String(value)
  const [draft, setDraft] = useState(spec.sensitive === true ? '' : shown)
  useEffect(() => setDraft(spec.sensitive === true ? '' : shown), [shown, spec.sensitive])
  const save = useMutation({ mutationFn: (next: string) => change({ lane: mod, draws: spec.sensitive === true ? [] : [{ key: queries.options(mod).queryKey, isExact: true, draw: (held: { readonly person: Readonly<Record<string, unknown>> }) => (String(held.person[name]) === next ? held : { ...held, person: { ...held.person, [name]: next } }) }], refused: `${spec.title ?? name} not saved`, send: () => read(api.mods[':name'].options.$put({ param: { name: mod }, json: { key: name, value: next } })) }) })
  const commit = (next: string) => {
    if (next !== shown || spec.sensitive === true) save.mutate(next)
  }
  return (
    <div className="flex flex-col gap-1.5 border-b border-border py-4 last:border-0 sm:flex-row sm:items-start sm:gap-6">
      <div className="flex flex-col gap-0.5 sm:w-1/2">
        <span className="font-medium">{spec.title ?? name}</span>
        {spec.description !== undefined && <span className="text-[13px] text-muted-foreground">{spec.description}</span>}
      </div>
      <div className="flex items-center gap-2 sm:w-1/2">
        {spec.type === 'boolean' ? (
          <Switch aria-label={spec.title ?? name} checked={shown === 'true'} onCheckedChange={(checked) => save.mutate(checked ? 'true' : 'false')} />
        ) : (
          <Input
            aria-label={spec.title ?? name}
            nativeInput
            type={spec.sensitive === true ? 'password' : spec.type === 'number' ? 'number' : 'text'}
            value={draft}
            placeholder={spec.sensitive === true ? 'Kept secret; type a new value' : spec.default === undefined || spec.default === '' ? '' : String(spec.default)}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => commit(draft)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit(draft)
            }}
          />
        )}
      </div>
    </div>
  )
}

function ModSettings({ mod, onClose }: { readonly mod: string; readonly onClose: () => void }) {
  const navigate = useNavigate()
  const meta = useShown(queries.meta())
  const row = meta.data?.mods.find((each) => each.name === mod)
  const options = useShown({ ...queries.options(mod), enabled: row !== undefined && Object.keys(row.options).length > 0 })
  const name = mod as ModName
  const turn = useMutation({ mutationFn: (isOn: boolean) => change({ lane: name, draws: [{ key: queries.meta().queryKey, isExact: true, draw: (meta: { readonly mods: readonly ModRow[] }) => withFields(meta, { mods: eachRow(meta.mods, (each) => (each.name === name ? withFields(each, { isOn }) : each)) }) }], refused: isOn ? `${name} not turned on` : `${name} not turned off`, send: () => read(isOn ? api.mods[':name'].on.$post({ param: { name } }) : api.mods[':name'].off.$post({ param: { name } })) }) })
  const remove = useMutation({
    mutationFn: () => read(api.mods[':name'].remove.$post({ param: { name } })),
    onSuccess: () => (onClose(), void navigate({ to: '/settings/mods' })),
    onSettled: refresh,
  })
  const [isRemoving, setRemoving] = useState(false)
  if (row === undefined) return meta.isPending ? <Loading className="p-8" /> : <div className="flex flex-1 items-center justify-center p-8 text-muted-foreground">{mod} is not installed.</div>
  const isSelf = row.name === 'cmod' || row.name === 'cmod-web-ui'
  return (
    <SettingsPage
      title={
        <span className="flex items-center gap-2">
          <Link to="/settings/mods" onClick={onClose} className="-ml-1 rounded-control p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Back to Mods">
            <ChevronLeft className="size-4" />
          </Link>
          {row.name}
          <span className="text-xs font-normal text-muted-foreground/70">{row.version}</span>
        </span>
      }
      description={row.description === '' ? undefined : row.description}
    >
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="flex flex-1 flex-col">
                <span className="font-medium">{row.isOn ? 'On' : 'Off'}</span>
                <span className="text-[13px] text-muted-foreground">{row.state}</span>
              </div>
              <Switch
                aria-label={row.isOn ? `Turn ${row.name} off` : `Turn ${row.name} on`}
                checked={row.isOn}
                disabled={turn.isPending || isSelf || row.isLinked}
                onCheckedChange={(checked) => turn.mutate(checked)}
                title={isSelf ? `This page runs on ${row.name}, so it cannot turn ${row.name} off. Run cmod disable ${row.name}.` : undefined}
              />
            </div>
            {row.isLinked && !isSelf && <p className="text-[13px] text-muted-foreground">Claude Code loads a linked mod in every session, so it stays on. cmod unlink {row.name} stops loading it.</p>}
            {row.unsatisfied.length > 0 && <p className="text-[13px] text-warning">{row.name} waits on {row.unsatisfied.join(', ')}.</p>}
            {row.stopped.map((each) => (
              <p key={each.program} className="text-[13px] text-destructive">
                {each.program} stopped: {each.reason}
              </p>
            ))}
          </div>
          {Object.keys(row.options).length > 0 && (
            <section className="flex flex-col">
              <h2 className="mb-1 text-xs font-medium text-muted-foreground/70 uppercase">Options</h2>
              {options.isError && <p className="text-destructive">{options.error.message}</p>}
              {Object.entries(row.options).map(([key, spec]) => (
                <OptionRow key={key} mod={name} name={key} spec={spec} value={options.data?.person[key]} />
              ))}
            </section>
          )}
          {!isSelf && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xs font-medium text-muted-foreground/70 uppercase">Remove</h2>
              <Dialog.Root open={isRemoving} onOpenChange={setRemoving}>
                <Dialog.Trigger className="self-start rounded-md border border-destructive/40 px-3 py-1.5 text-destructive hover:bg-destructive/10">Remove {row.name}</Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
                  <Dialog.Content className="fixed top-1/3 left-1/2 z-50 flex w-[min(440px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-border bg-card p-5">
                    <Dialog.Title className="font-semibold">Remove {row.name}?</Dialog.Title>
                    <Dialog.Description className="text-muted-foreground">Claude Code uninstalls {row.name} and cmod runs its uninstall step, which deletes its data and secrets on this computer.</Dialog.Description>
                    {remove.isError && <p className="text-xs text-destructive">{remove.error.message}</p>}
                    <div className="flex justify-end gap-2">
                      <Dialog.Close className="rounded-md border border-border px-3 py-1.5 hover:bg-accent">Keep it</Dialog.Close>
                      <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className="rounded-md bg-destructive px-3 py-1.5 text-white disabled:opacity-50">
                        {remove.isPending ? 'Removing…' : `Remove ${row.name}`}
                      </button>
                    </div>
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
            </section>
          )}
          <Link to="/settings/log" search={{ mod: row.name }} className="self-start text-[13px] text-primary hover:underline">
            {row.name}'s failures in the Log
          </Link>
    </SettingsPage>
  )
}
