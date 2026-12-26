import { AgentTile } from './agent-look.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouterState } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { ArrowRightLeft, AtSign, Bell, BellOff, Bookmark, Check, CircleDot, Clock, CornerDownLeft, Cpu, Gauge, Hash, Inbox, Layers, Link, MessageSquare, File, Folder, ScrollText, Search, Settings2, SquarePen, Unlock, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react'
import { canRun, chipsOf, emptyLine, pickCommand, pickOf, pickOption, rowsFor, slotOf, stepBack, suggested, type Command as Choice, type Line } from '../../shared/command-line.js'
import { cutTo } from '../../shared/held-words.js'
import { cn } from '../lib/utils.js'
import { useCommands } from '../lib/commands.js'
import { conversationsRow, useFound, type Found, type FoundGroup } from '../lib/found.js'
import { countMenuPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { Loading } from './loading.js'
import { Dialog, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Kbd, KbdGroup } from './ui/kbd.js'
import { Underlined } from './suggestion-list.js'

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

export const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

const runRow = 'run'

/** Nothing is picked. cmdk picks the first row by itself when its value is empty. */
const noRow = 'none'

/** Raycast's place for its window: near the top, so it stays there while its list grows. */
export const pickerWindow = 'fixed top-[12vh] left-1/2 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden shadow-2xl'

const itemClass = 'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11'

const icons: Readonly<Record<string, LucideIcon>> = { stage: ArrowRightLeft, assign: AtSign, unblock: Unlock, remind: Clock, level: Bell, unread: CircleDot, save: Bookmark, unsave: Bookmark, done: Check, copy: Link, notify: BellOff, channel: Hash, session: Layers, thread: MessageSquare, new: SquarePen, activity: Inbox, usage: Gauge, mods: Settings2, mod: Settings2, machines: Cpu, log: ScrollText, project: Folder, post: MessageSquare, file: File, agents: Settings2, skills: Settings2, roles: Settings2, notifications: Bell, [conversationsRow]: Search }

function RowIcon({ id }: { readonly id: string }) {
  const session = /^(?:session:|message:)([^/]+)/.exec(id)?.[1]
  if (session !== undefined) return <AgentTile id={session} size="row" />
  const Icon = icons[id.split(':')[0] ?? '']
  return Icon === undefined ? null : <Icon className="size-4 shrink-0 text-muted-foreground" />
}

export function CommandMenu() {
  const open = useSyncExternalStore(subscribe, () => isOpen)
  // Read ahead, so the suggestions stand there as the menu opens.
  useQuery(queries.picks())
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.key === 'k' || event.key === 'p') && !event.shiftKey && !event.altKey && (isMac ? event.metaKey : event.ctrlKey)) {
        event.preventDefault()
        setOpen(!isOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    // The line takes Esc itself, because it first clears the words and takes the last pick back.
    <Dialog open={open} onOpenChange={(next, { reason, cancel }) => (reason === 'escape-key' ? cancel() : setOpen(next))}>
      <DialogPopup variant="solid" showCloseButton={false} bottomStickOnMobile={false} className={pickerWindow}>
        <DialogTitle className="sr-only">Search, jump, or run a command</DialogTitle>
        <CommandLine onClose={() => setOpen(false)} />
      </DialogPopup>
    </Dialog>
  )
}

/** The line of a post or a conversation that holds the words, with them in white. */
function HeldLine({ line, query, near }: { readonly line: string; readonly query: string; readonly near?: readonly string[] | undefined }) {
  const { text, places } = cutTo(line, query, near)
  return (
    <span className="block truncate text-xs text-muted-foreground/85">
      {places.map(([start, end], index) => (
        <span key={start}>
          {text.slice(places[index - 1]?.[1] ?? 0, start)}
          <mark className="bg-transparent font-semibold text-foreground">{text.slice(start, end)}</mark>
        </span>
      ))}
      {text.slice(places.at(-1)?.[1] ?? 0)}
    </span>
  )
}

const opened: Readonly<Record<string, string>> = { channel: 'channel', session: 'session', thread: 'thread', post: 'thread', message: 'session', project: 'project', file: 'file', mod: 'mod' }

/** What Return does with the picked row, for the bar at the bottom. */
const returnOf = (choice: Choice | undefined): string => {
  if (choice === undefined) return 'Pick'
  if (choice.id === conversationsRow) return 'Search conversations'
  if (choice.isPlace !== true) return choice.slots.length === 0 ? 'Add command' : 'Pick command'
  return `Open ${opened[choice.id.split(':')[0] ?? ''] ?? 'page'}`
}

const mostNames = 20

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
  const picks = useQuery(queries.picks()).data ?? {}
  const isFresh = !hasChips && query === ''
  const suggestions = isFresh ? suggested(commands, picks) : []
  const isSuggested = new Set(suggestions.map(({ id }) => id))
  const named = rowsFor(line, commands, query, picks).filter(({ id, group }) => !isSuggested.has(id) && (query !== '' || (group !== 'Threads' && group !== 'Files')))
  const [inConversations, setInConversations] = useState('')
  const shown = slot === undefined ? named.slice(0, mostNames) : named
  const found = useFound(hasChips ? '' : query, inConversations, (thread) => shown.some(({ id }) => id === `thread:${thread}`))
  const groups: readonly (Omit<FoundGroup, 'rows'> & { readonly rows: readonly (Partial<Found> & { readonly id: string; readonly label: string })[] })[] =
    query === '' && slot === undefined
      ? [{ name: 'Suggestions', rows: suggestions }, ...[...new Set(named.map((row) => row.group ?? ''))].map((name) => ({ name, rows: named.filter((row) => row.group === name) }))]
      : [{ name: '', rows: shown }, ...found]
  const ids = [...(isReady && query === '' ? [runRow] : []), ...groups.flatMap(({ rows }) => rows.map((row) => row.id))]
  const isSearching = groups.some(({ isPending }) => isPending === true)
  const first = ids[0] === conversationsRow && isSearching ? undefined : ids[0]
  // The row that searched conversations gives its place to what it found, and so does the pick.
  const next = chosen === conversationsRow ? ids.find((id) => id.startsWith('message:')) : first
  const value = ids.includes(chosen) ? chosen : (next ?? noRow)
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
  const choiceOf = (id: string): Choice | undefined => commands.find((each) => each.id === id) ?? found.flatMap(({ rows }) => rows).find((each) => each.id === id)
  const pick = (id: string) => {
    const option = slot?.options.find((each) => each.id === id)
    if (option !== undefined) return move(pickOption(line, option), 1)
    if (id === conversationsRow) return (setChosen(id), setInConversations(query.trim()))
    const command = choiceOf(id)
    if (command === undefined) return
    if (!id.startsWith('post:') && !id.startsWith('message:')) countMenuPick(pickOf(command))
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
    <Command loop shouldFilter={false} label={slot?.prompt ?? 'Commands and places'} value={value} onValueChange={(id) => (id !== conversationsRow || !isSearching) && setChosen(id)} onKeyDown={onKeyDown}>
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
        <Command.Input ref={input} autoFocus value={query} onValueChange={search} placeholder={slot?.prompt ?? (isReady ? 'Add another, or run' : 'Go to anything, search, or run a command')} className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70 pointer-coarse:text-[16px]" />
      </div>
      {running.isError && <p className="border-b border-border px-3.5 py-2 text-[13px] text-destructive">{running.error.message}</p>}
      <Command.List className="command-menu-list">
        <div key={JSON.stringify(chipsOf(line).map((chips) => chips.map((chip) => chip.id)))} style={{ '--from': `${direction * 16}px` } as CSSProperties} className="command-menu-rows p-1.5">
          {ids.length === 0 && !isSearching && <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</p>}
          {ids[0] === runRow && (
            <Command.Item value={runRow} onSelect={run} className={cn(itemClass, 'font-semibold text-primary')}>
              Run {line.clauses.length === 1 ? 'it' : `all ${line.clauses.length}`}
              <CornerDownLeft className="ml-auto size-3.5" />
            </Command.Item>
          )}
          {groups.filter(({ rows, isPending, problem }) => rows.length > 0 || isPending === true || problem !== undefined).map((group) => (
            <Command.Group key={group.name} forceMount heading={group.name || undefined} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground/80">
              {group.rows.map((row) => (
                <Command.Item key={row.id} value={row.id} onSelect={() => pick(row.id)} className={itemClass}>
                  {slot === undefined ? <RowIcon id={row.id} /> : slot.areAgents === true && <AgentTile id={row.id} size="row" />}
                  <span className={cn('min-w-0 truncate', row.line !== undefined && 'flex-1')}>
                    <span className="block truncate">
                      <Underlined label={row.label} query={query} />
                    </span>
                    {row.line === null ? <Loading rows={1} className="h-4 justify-center py-0" /> : row.line !== undefined && row.line !== '' && <HeldLine line={row.line} query={query} near={row.near} />}
                  </span>
                  {row.hint !== undefined && <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{row.hint}</span>}
                </Command.Item>
              ))}
              {group.isPending === true && group.rows.length === 0 && <Loading rows={2} className="px-2.5 py-2" />}
              {group.problem !== undefined && <p className="px-2.5 py-1.5 text-[13px] text-muted-foreground">{group.problem}</p>}
            </Command.Group>
          ))}
        </div>
      </Command.List>
      <div className="flex items-center justify-end gap-4 border-t border-border px-3.5 py-2 text-xs text-muted-foreground pointer-coarse:hidden">
        {value !== noRow && (
          <KbdGroup className="font-sans">
            {value === runRow ? 'Run' : slot === undefined ? returnOf(choiceOf(value)) : 'Pick'}
            <Kbd>↵</Kbd>
          </KbdGroup>
        )}
        <KbdGroup className="font-sans">
          {query !== '' ? 'Clear' : hasChips ? 'Back' : 'Close'}
          <Kbd>Esc</Kbd>
        </KbdGroup>
      </div>
    </Command>
  )
}
