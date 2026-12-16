import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { Cpu, Gauge, Layers, Monitor, ScrollText, Settings2 } from 'lucide-react'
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

const itemClass = 'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-muted data-[selected=true]:bg-hover data-[selected=true]:text-fg'

export function CommandMenu() {
  const open = useSyncExternalStore(subscribe, () => isOpen)
  const navigate = useNavigate()
  const sessions = useQuery(queries.sessions())
  const computer = useQuery(queries.computer())
  const meta = useQuery(queries.meta())
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-raised shadow-2xl" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Search or jump</Dialog.Title>
          <Command loop>
            <Command.Input autoFocus placeholder="Jump to a session, a view, or a setting" className="w-full border-b border-line bg-transparent px-4 py-3 text-[15px] text-fg placeholder:text-faint focus:outline-none" />
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-muted">Nothing matches.</Command.Empty>
              <Command.Group heading="Sessions" className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-faint">
                {rowsOf(sessions.data ?? []).map((row) => (
                  <Command.Item key={row.session.id} value={`${row.session.title} ${row.project} ${row.session.id}`} onSelect={() => go(`/sessions/${row.session.id}`)} className={itemClass}>
                    <Layers className="size-4 shrink-0" />
                    <span className="truncate text-fg">{row.session.title}</span>
                    <span className="truncate text-faint">{row.project}</span>
                    <span className="ml-auto shrink-0 text-xs text-faint">{groupTitles[row.group]}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-faint">
                <Command.Item onSelect={() => go('/sessions')} className={itemClass}>
                  <Layers className="size-4" /> Sessions
                </Command.Item>
                {meta.data?.sections.includes('machines') === true && (
                  <Command.Item onSelect={() => go('/machines')} className={itemClass}>
                    <Cpu className="size-4" /> Machines
                  </Command.Item>
                )}
                {meta.data?.sections.includes('usage') === true && (
                  <Command.Item onSelect={() => go('/usage')} className={itemClass}>
                    <Gauge className="size-4" /> Usage
                  </Command.Item>
                )}
                {computer.data?.map((view) => (
                  <Command.Item key={`${view.mod}/${view.id}`} value={`${view.title} ${view.mod} this computer`} onSelect={() => go(`/computer/${view.mod}/${view.id}`)} className={itemClass}>
                    <Monitor className="size-4" /> {view.title}
                    <span className="ml-auto text-xs text-faint">This computer</span>
                  </Command.Item>
                ))}
                <Command.Item onSelect={() => go('/log')} className={itemClass}>
                  <ScrollText className="size-4" /> Log
                </Command.Item>
                <Command.Item onSelect={() => go('/settings')} className={itemClass}>
                  <Settings2 className="size-4" /> Settings
                </Command.Item>
                {meta.data?.mods.map((mod) => (
                  <Command.Item key={mod.name} value={`settings ${mod.name}`} onSelect={() => go(`/settings/${mod.name}`)} className={itemClass}>
                    <Settings2 className="size-4" /> Settings · {mod.name}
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
