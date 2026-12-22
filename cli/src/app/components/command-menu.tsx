import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { useRouterState } from '@tanstack/react-router'
import { ArrowRightLeft, AtSign, Bell, BellOff, Bookmark, Check, CircleDot, Clock, CornerDownLeft, Cpu, Gauge, Hash, Inbox, Layers, Link, MessageSquare, ScrollText, Search, Settings2, SquarePen, Unlock, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { canRun, chipsOf, emptyLine, pickCommand, pickOption, rowsFor, slotOf, stepBack, type Command, type Line } from '../../shared/command-line.js'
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

const icons: Readonly<Record<string, LucideIcon>> = { stage: ArrowRightLeft, assign: AtSign, unblock: Unlock, remind: Clock, follow: Bell, unread: CircleDot, save: Bookmark, clear: Check, copy: Link, notify: BellOff, channel: Hash, session: Layers, thread: MessageSquare, new: SquarePen, activity: Inbox, usage: Gauge, mods: Settings2, mod: Settings2, machines: Cpu, log: ScrollText }

function RowIcon({ id }: { readonly id: string }) {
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
  const [chosen, setChosen] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [failure, setFailure] = useState<string | null>(null)
  const [isRunning, setRunning] = useState(false)
  const commands = useCommands(thread, query)
  const slot = slotOf(line)
  const isReady = canRun(line)
  const found = rowsFor(line, commands, query)
  const rows = isReady && query === '' ? [{ id: runRow, label: 'Run', hint: '', group: '' }, ...found] : found
  const picked = Math.min(chosen, Math.max(rows.length - 1, 0))
  const listId = useId()
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [height, setHeight] = useState<number | null>(null)
  const step = `${line.clauses.length}.${line.open?.command.id ?? ''}.${line.open?.picked.length ?? ''}`

  useLayoutEffect(() => {
    const element = list.current
    if (element === null) return
    const watcher = new ResizeObserver(() => setHeight(element.offsetHeight))
    watcher.observe(element)
    return () => watcher.disconnect()
  }, [step])
  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [picked, step])

  const move = (next: Line, towards: 1 | -1) => {
    setLine(next)
    setDirection(towards)
    setQuery('')
    setChosen(0)
    setFailure(null)
    input.current?.focus()
  }
  const run = async () => {
    if (isRunning) return
    setRunning(true)
    setFailure(null)
    let left = line.clauses
    try {
      for (const { command, picked: values } of line.clauses) {
        await command.run(values)
        left = left.slice(1)
      }
      onClose()
    } catch (error) {
      setLine({ clauses: left, open: null })
      setFailure(error instanceof Error ? error.message : String(error))
      setRunning(false)
    }
  }
  const pick = (id: string) => {
    if (id === runRow) return void run()
    if (slot !== undefined) {
      const option = slot.options.find((each) => each.id === id)
      return option === undefined ? undefined : move(pickOption(line, option), 1)
    }
    const command = commands.find((each: Command) => each.id === id)
    if (command === undefined) return
    if (command.isPlace !== true) return move(pickCommand(line, command), 1)
    onClose()
    command.run([])
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (rows.length > 0) setChosen((picked + (event.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if ((event.metaKey || event.ctrlKey) && isReady) void run()
      else if (rows[picked] !== undefined) pick(rows[picked].id)
    } else if (event.key === 'Backspace' && query === '' && line !== emptyLine) {
      event.preventDefault()
      move(stepBack(line), -1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      if (query !== '') (setQuery(''), setChosen(0))
      else if (chipsOf(line).length > 0) move(stepBack(line), -1)
      else onClose()
    }
  }
  return (
    <>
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
        <input
          ref={input}
          autoFocus
          value={query}
          onChange={(event) => (setQuery(event.target.value), setChosen(0))}
          onKeyDown={onKeyDown}
          placeholder={slot?.prompt ?? (isReady ? 'Add another, or run' : 'Search, jump, or run a command')}
          role="combobox"
          aria-label={slot?.prompt ?? 'Search, jump, or run a command'}
          aria-autocomplete="list"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={rows.length > 0 ? `${listId}-${picked}` : undefined}
          className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70 pointer-coarse:text-[16px]"
        />
      </div>
      {failure !== null && <p className="border-b border-border px-3.5 py-2 text-[13px] text-destructive">{failure}</p>}
      <div className="command-menu-clip" style={{ height: height ?? undefined }}>
        <div ref={list} key={step} id={listId} role="listbox" aria-label={slot?.prompt ?? 'Commands and places'} aria-busy={isRunning} style={{ '--from': `${direction * 16}px` } as React.CSSProperties} className="command-menu-rows max-h-[min(60vh,28rem)] overflow-y-auto p-1.5">
          {rows.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</p>}
          {rows.map((row, index) => (
            <div key={row.id} role="presentation">
              {query === '' && slot === undefined && row.group !== '' && row.group !== rows[index - 1]?.group && <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground/80">{row.group}</div>}
              <div
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === picked}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => index !== picked && setChosen(index)}
                onClick={() => pick(row.id)}
                className={cn('flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] pointer-coarse:min-h-11', index === picked && 'bg-accent', row.id === runRow && 'font-semibold text-primary')}
              >
                {slot === undefined && <RowIcon id={row.id} />}
                <span className="min-w-0 truncate">{row.id === runRow ? `Run ${line.clauses.length === 1 ? 'it' : `all ${line.clauses.length}`}` : <Underlined label={row.label} query={query} />}</span>
                {row.hint !== undefined && <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{row.hint}</span>}
                {row.id === runRow && <CornerDownLeft className="ml-auto size-3.5" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
