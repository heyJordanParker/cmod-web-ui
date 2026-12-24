import { LookTile } from './agent-look.js'
import { useLook } from '../lib/looks.js'
import * as Dialog from '@radix-ui/react-dialog'
import { useMutation } from '@tanstack/react-query'
import { useRouterState } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { ArrowRightLeft, AtSign, Bell, BellOff, Bookmark, Check, CircleDot, Clock, CornerDownLeft, Cpu, Gauge, Hash, Inbox, Layers, Link, MessageSquare, ScrollText, Search, Settings2, SquarePen, Unlock, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react'
import { canRun, chipsOf, emptyLine, pickCommand, pickOption, rowsFor, slotOf, stepBack, type Line } from '../../shared/command-line.js'
import { cn } from '../lib/utils.js'
import { useCommands } from '../lib/commands.js'
import { Underlined } from './message-box.js'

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

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

const runRow = 'run'

const itemClass = 'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11'

const icons: Readonly<Record<string, LucideIcon>> = { stage: ArrowRightLeft, assign: AtSign, unblock: Unlock, remind: Clock, level: Bell, unread: CircleDot, save: Bookmark, unsave: Bookmark, done: Check, copy: Link, notify: BellOff, channel: Hash, session: Layers, thread: MessageSquare, new: SquarePen, activity: Inbox, usage: Gauge, mods: Settings2, mod: Settings2, machines: Cpu, log: ScrollText }

function RowIcon({ id }: { readonly id: string }) {
  const agent = useLook(id.startsWith('session:') ? id.slice('session:'.length) : id)
  if (agent !== undefined) return <LookTile look={agent} size="row" />
  const Icon = icons[id.split(':')[0] ?? '']
  return Icon === undefined ? null : <Icon className="size-4 shrink-0 text-muted-foreground" />
}

export function CommandMenu() {
  const open = useSyncExternalStore(subscribe, () => isOpen)
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'k' && (isMac ? event.metaKey : event.ctrlKey)) {
        event.preventDefault()
        setOpen(!isOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content onEscapeKeyDown={(event) => event.preventDefault()} className="command-menu fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Search, jump, or run a command</Dialog.Title>
          <CommandLine onClose={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function CommandLine({ onClose }: { readonly onClose: () => void }) {
  const thread = useRouterState({ select: ({ location }) => (location.search as { readonly thread?: string }).thread })
  const [line, setLine] = useState<Line>(emptyLine)
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState('')
  const [direction, setDirection] = useState<1 | -1>(1)
  const input = useRef<HTMLInputElement>(null)
  const commands = useCommands(thread, query)
  const slot = slotOf(line)
  const isReady = canRun(line)
  const hasChips = line.open !== null || line.clauses.length > 0
  const rows = rowsFor(line, commands, query)
  const ids = [...(isReady && query === '' ? [runRow] : []), ...rows.map((row) => row.id)]
  const groups = query === '' && slot === undefined ? [...new Set(rows.map((row) => row.group ?? ''))].map((name) => ({ name, rows: rows.filter((row) => row.group === name) })) : [{ name: '', rows }]
  const running = useMutation({
    mutationFn: async () => {
      let left = line.clauses
      try {
        for (const { command, picked } of line.clauses) {
          await command.run(picked)
          left = left.slice(1)
        }
      } finally {
        setLine({ clauses: left, open: null })
      }
    },
    onSuccess: onClose,
  })
  const search = (typed: string) => {
    setQuery(typed)
    setChosen('')
  }
  const move = (next: Line, towards: 1 | -1) => {
    setLine(next)
    setDirection(towards)
    search('')
    running.reset()
    input.current?.focus()
  }
  const run = () => !running.isPending && running.mutate()
  const pick = (id: string) => {
    const option = slot?.options.find((each) => each.id === id)
    if (option !== undefined) return move(pickOption(line, option), 1)
    const command = commands.find((each) => each.id === id)
    if (command === undefined) return
    if (command.isPlace !== true) return move(pickCommand(line, command), 1)
    onClose()
    command.run([])
  }
  const goBack = () => {
    if (query !== '') search('')
    else if (hasChips) move(stepBack(line), -1)
    else onClose()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && isReady) run()
    else if (event.key === 'Escape' || (event.key === 'Backspace' && query === '' && hasChips)) goBack()
    else return
    event.preventDefault()
  }
  return (
    <Command loop shouldFilter={false} label={slot?.prompt ?? 'Commands and places'} value={ids.includes(chosen) ? chosen : (ids[0] ?? '')} onValueChange={setChosen} onKeyDown={onKeyDown}>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3.5 py-2.5" onClick={() => input.current?.focus()}>
        <Search className="size-4 shrink-0 text-muted-foreground/70" />
        {chipsOf(line).map((chips, at) => (
          <span key={at} className="contents">
            {at > 0 && <span className="text-xs text-muted-foreground">and</span>}
            {chips.map((chip, index) => (
              <span key={`${index}.${chip.id}`} className={cn('command-chip max-w-60 truncate rounded-md px-1.5 py-0.5 text-[13px] font-medium', index === 0 ? 'bg-foreground/8 text-foreground' : 'bg-primary/12 text-primary')}>
                {chip.label}
              </span>
            ))}
          </span>
        ))}
        <Command.Input ref={input} autoFocus value={query} onValueChange={search} placeholder={slot?.prompt ?? (isReady ? 'Add another, or run' : 'Search, jump, or run a command')} className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70 pointer-coarse:text-[16px]" />
      </div>
      {running.isError && <p className="border-b border-border px-3.5 py-2 text-[13px] text-destructive">{running.error.message}</p>}
      <Command.List className="command-menu-list">
        <div key={JSON.stringify(chipsOf(line).map((chips) => chips.map((chip) => chip.id)))} style={{ '--from': `${direction * 16}px` } as CSSProperties} className="command-menu-rows p-1.5">
          <Command.Empty className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</Command.Empty>
          {ids[0] === runRow && (
            <Command.Item value={runRow} onSelect={run} className={cn(itemClass, 'font-semibold text-primary')}>
              Run {line.clauses.length === 1 ? 'it' : `all ${line.clauses.length}`}
              <CornerDownLeft className="ml-auto size-3.5" />
            </Command.Item>
          )}
          {groups.map((group) => (
            <Command.Group key={group.name} heading={group.name || undefined} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground/80">
              {group.rows.map((row) => (
                <Command.Item key={row.id} value={row.id} onSelect={() => pick(row.id)} className={itemClass}>
                  <RowIcon id={row.id} />
                  <span className="min-w-0 truncate">
                    <Underlined label={row.label} query={query} />
                  </span>
                  {row.hint !== undefined && <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{row.hint}</span>}
                </Command.Item>
              ))}
            </Command.Group>
          ))}
        </div>
      </Command.List>
    </Command>
  )
}
