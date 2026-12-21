import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { Cpu, Gauge, Layers, ScrollText, Settings2, SquarePen } from 'lucide-react'
import { useEffect, useSyncExternalStore } from 'react'
import { groupTitles, rowsOf } from '../../shared/rows.js'
import { queries } from '../lib/query.js'

let isOpen = false

const listeners = new Set<() => void>()

function setOpen(next: boolean) {
  isOpen = next
  for (const listener of listeners) listener()
}

export const openCommandMenu = () => setOpen(true)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const itemClass = 'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-muted-foreground data-[selected=true]:bg-accent data-[selected=true]:text-foreground'

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

export function CommandMenu() {
  const open = useSyncExternalStore(subscribe, () => isOpen)
  const navigate = useNavigate()
  const sessions = useQuery(queries.sessions())
  const meta = useQuery(queries.meta())
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'k' && (isMac ? event.metaKey : event.ctrlKey)) {
        event.preventDefault()
        setOpen(!isOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const go = (to: string) => {
    setOpen(false)
    void navigate({ to })
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-2xl" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Search or jump</Dialog.Title>
          <Command loop>
            <Command.Input autoFocus placeholder="Search sessions, pages, and mods" className="w-full border-b border-border bg-transparent px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none" />
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-muted-foreground">Nothing matches.</Command.Empty>
              <Command.Group heading="Sessions" className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground/70">
                {rowsOf(sessions.data ?? []).map((row) => (
                  <Command.Item key={row.session.id} value={`${row.session.title} ${row.project} ${row.session.id}`} onSelect={() => go(`/sessions/${row.session.id}`)} className={itemClass}>
                    <Layers className="size-4 shrink-0" />
                    <span className="truncate text-foreground">{row.session.title}</span>
                    <span className="truncate text-muted-foreground/70">{row.project}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground/70">{groupTitles[row.group]}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground/70">
                <Command.Item onSelect={() => go('/')} className={itemClass}>
                  <SquarePen className="size-4" /> New session
                </Command.Item>
                {meta.data?.sections.includes('usage') === true && (
                  <Command.Item onSelect={() => go('/usage')} className={itemClass}>
                    <Gauge className="size-4" /> Usage
                  </Command.Item>
                )}
                <Command.Item onSelect={() => go('/settings/mods')} className={itemClass}>
                  <Settings2 className="size-4" /> Mods
                  <span className="ml-auto text-xs text-muted-foreground/70">Settings</span>
                </Command.Item>
                {meta.data?.sections.includes('machines') === true && (
                  <Command.Item onSelect={() => go('/settings/machines')} className={itemClass}>
                    <Cpu className="size-4" /> Machines
                    <span className="ml-auto text-xs text-muted-foreground/70">Settings</span>
                  </Command.Item>
                )}
                <Command.Item onSelect={() => go('/settings/log')} className={itemClass}>
                  <ScrollText className="size-4" /> Log
                  <span className="ml-auto text-xs text-muted-foreground/70">Settings</span>
                </Command.Item>
                {meta.data?.mods.map((mod) => (
                  <Command.Item key={mod.name} value={`settings ${mod.name}`} onSelect={() => go(`/settings/mods/${mod.name}`)} className={itemClass}>
                    <Settings2 className="size-4" /> {mod.name}
                    <span className="ml-auto text-xs text-muted-foreground/70">Mods</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
