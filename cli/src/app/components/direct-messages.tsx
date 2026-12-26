import * as Dialog from '@radix-ui/react-dialog'
import { Link, useNavigate } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { BellOff, CheckCheck, Ellipsis, Hash, Loader2, Pencil, Plus, Search, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { directsIn } from '../../shared/direct.js'
import { choicesFor, type Choice } from '../../shared/known.js'
import { mentionIdOf } from '../../shared/mentions.js'
import { openDirect, startDirect, useAgentName } from '../lib/directs.js'
import { useDrafts } from '../lib/drafts.js'
import { useShown } from '../lib/pending.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { AgentTile, NamedTile } from './agent-look.js'
import { useChannelActions } from './channel-actions.js'
import { useMarkChannelRead } from './mark-all-read.js'
import { useDirectory, useMentionables } from './mention.js'
import { Underlined } from './suggestion-list.js'
import { useLevelItems } from './notification-settings.js'
import { ContextMenu, MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

const row = 'flex w-full min-w-0 items-center gap-2 rounded-control px-2.5 py-1 text-left text-muted-foreground hover:bg-accent hover:text-foreground'

/** What the menu of a conversation holds, in the sidebar and over the conversation. */
export function useDirectItems(channel: string | undefined, onClosed: () => void): { readonly items: Action[]; readonly isMuted: boolean } {
  const read = useMarkChannelRead(channel)
  const notifications = useLevelItems(channel)
  const { archive } = useChannelActions()
  if (channel === undefined) return { items: [], isMuted: false }
  return {
    isMuted: notifications.level === 'mute',
    items: [
      { label: 'Mark as read', icon: <CheckCheck />, isDisabled: read.count === 0, onSelect: read.mark },
      notifications.item,
      null,
      { label: 'Close conversation', icon: <X />, onSelect: () => (archive.mutate(channel), onClosed()) },
    ],
  }
}

function DirectLink({ channel, agent, isHere, isUnread, onNavigate }: { readonly channel: string; readonly agent: string; readonly isHere: boolean; readonly isUnread: boolean; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  const name = useAgentName(agent)
  const { items, isMuted } = useDirectItems(channel, () => isHere && void navigate({ to: '/board', search: { view: 'activity' } }))
  const isDrafted = useDrafts((state) => (state.drafts[`channel:${channel}`]?.text ?? '').trim() !== '')
  return (
    <ContextMenu items={items}>
      <div className="group/direct relative" data-direct={agent}>
        <Link to="/board" search={{ channel }} onClick={onNavigate} className={cn(row, isHere && 'bg-accent !text-foreground')}>
          <AgentTile id={agent} size="row" />
          <span className={cn('min-w-0 flex-1 truncate', isMuted ? 'text-muted-foreground/50' : isUnread && 'font-semibold text-foreground')}>{name}</span>
          {isDrafted && !isHere && <Pencil aria-label="Message not sent" className="size-3 shrink-0 group-hover/direct:invisible" />}
          {isMuted && <BellOff aria-label="Muted" className="size-3 shrink-0 text-muted-foreground/50 group-hover/direct:invisible" />}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger render={<button type="button" aria-label={`${name} options`} className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-0.5 text-muted-foreground opacity-0 group-hover/direct:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
            <Ellipsis className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <MenuActions items={items} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </ContextMenu>
  )
}

/** The agents the person added, and a row that adds one. */
export function DirectMessages({ openChannel, unread, onAdd, onNavigate }: { readonly openChannel: string | undefined; readonly unread: ReadonlySet<string>; readonly onAdd: () => void; readonly onNavigate: () => void }) {
  const channels = useShown(queries.channels()).data ?? []
  const threads = useShown(queries.threads([], [])).data?.threads ?? []
  const newest = new Map<string, string>()
  for (const { message } of threads) if (message.createdAt > (newest.get(message.channel) ?? '')) newest.set(message.channel, message.createdAt)
  return (
    <>
      {directsIn(channels, newest).map(({ channel, agent }) => (
        <DirectLink key={channel} channel={channel} agent={agent} isHere={openChannel === channel} isUnread={unread.has(channel)} onNavigate={onNavigate} />
      ))}
      <button type="button" onClick={onAdd} className={row}>
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/8">
          <Plus className="size-3.5" />
        </span>
        Message an agent
      </button>
    </>
  )
}

function takeCursor(box: HTMLElement): void {
  if (!matchMedia('(pointer: fine)').matches) return
  box.focus({ preventScroll: true })
  if (box instanceof HTMLTextAreaElement) return
  window.getSelection()?.selectAllChildren(box)
  window.getSelection()?.collapseToEnd()
}

function whenDrawn(channel: string, does: (box: HTMLElement | null) => void, tries = 120): void {
  const box = document.querySelector<HTMLElement>(`[data-draft="channel:${CSS.escape(channel)}"] :is(.message-box[contenteditable], textarea.message-box)`)
  if (box !== null || tries === 0) return does(box)
  requestAnimationFrame(() => whenDrawn(channel, does, tries - 1))
}

/** Whether the list of agents is open, whose field still takes what the person types. */
export const isPickingAgent = (): boolean => document.querySelector('[data-agent-picker]') !== null

/** Slack's list of people to message. What is typed after the pick goes into the box of the conversation. */
export function MessageAnAgent({ isOpen, setOpen, onNavigate }: { readonly isOpen: boolean; readonly setOpen: (isOpen: boolean) => void; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  const isPicked = useRef(false)
  const go = (channel: string) => {
    isPicked.current = true
    void navigate({ to: '/board', search: { channel } })
    whenDrawn(channel, (box) => {
      const typed = document.querySelector<HTMLInputElement>('[data-agent-picker] input')?.value ?? ''
      const { drafts, write } = useDrafts.getState()
      flushSync(() => {
        if (typed !== '') write(`channel:${channel}`, (drafts[`channel:${channel}`]?.text ?? '') + typed)
        setOpen(false)
        onNavigate()
      })
      if (box !== null) takeCursor(box)
    })
  }
  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!isPicked.current) return
            event.preventDefault()
            isPicked.current = false
          }}
          className="command-menu fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
        >
          <Dialog.Title className="sr-only">Message an agent</Dialog.Title>
          <AgentPicker onPick={go} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const item = 'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11'

const noChannels: readonly string[] = []

type Idle = { readonly name: string; readonly project: string | null }

/** Whom a message can go to: the agents and channels that match, in the order of the @ list, then the agents no session runs as. */
export function useReceivers(wanted: string, channels: readonly string[] = noChannels): { readonly choices: readonly Choice[]; readonly idle: readonly Idle[] } {
  const names = useDirectory()
  const sessions = useMentionables()
  const picks = useShown(queries.picks()).data ?? {}
  const looks = useShown(queries.looks()).data
  const known = useMemo(() => ({ names, sessions, channels, threads: [] }), [names, sessions, channels])
  const choices = choicesFor(wanted, known, new Date(), picks).filter((each) => each.kind === 'agent' || each.kind === 'channel')
  const running = new Set(sessions.map((each) => looks?.authors[mentionIdOf(each)]))
  const idle = (looks?.agents ?? []).filter((each, index) => !running.has(index) && each.name.toLowerCase().includes(wanted.trim().toLowerCase()) && !choices.some(({ kind, label }) => kind === 'agent' && label === each.name))
  return { choices, idle }
}

export const idleKey = ({ name, project }: Idle): string => `file ${project ?? ''} ${name}`

export const ReceiverRow = ({ choice, query, onPick }: { readonly choice: Choice; readonly query: string; readonly onPick: () => void }) => (
  <Command.Item value={`${choice.kind}:${choice.id}`} onSelect={onPick} className={item}>
    {choice.kind === 'channel' ? <Hash className="size-5 shrink-0 p-0.5 text-muted-foreground" /> : <AgentTile id={choice.id} size="row" />}
    <span className="max-w-3/4 shrink-0 truncate">
      <Underlined label={choice.label} query={query} />
    </span>
    <span className="ml-auto min-w-0 truncate text-xs text-muted-foreground">{choice.detail}</span>
  </Command.Item>
)

export const IdleRow = ({ agent, query, isPicked = false, onPick }: { readonly agent: Idle; readonly query: string; readonly isPicked?: boolean; readonly onPick: () => void }) => (
  <Command.Item value={idleKey(agent)} onSelect={onPick} className={item}>
    <NamedTile name={agent.name} project={agent.project} />
    <span className="max-w-3/4 shrink-0 truncate">
      <Underlined label={agent.name} query={query} />
    </span>
    <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      {isPicked && <Loader2 className="size-3.5 shrink-0 animate-spin" />}
      <span className="truncate">{agent.project === null ? 'Not running' : `${agent.project.split('/').at(-1)} · Not running`}</span>
    </span>
  </Command.Item>
)

function AgentPicker({ onPick }: { readonly onPick: (channel: string) => void }) {
  const [query, setQuery] = useState('')
  /** The row that was picked. The field then holds what the person types on, until the box of the conversation takes it. */
  const [picked, setPicked] = useState<{ readonly key: string; readonly query: string } | null>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const wanted = picked?.query ?? query
  const { choices, idle } = useReceivers(wanted)
  const pick = (key: string, channel: () => string | Promise<string>) => {
    if (picked !== null) return
    flushSync(() => (setPicked({ key, query }), setQuery(''), setRefused(null)))
    void Promise.resolve(channel()).then(onPick, (error: unknown) => (setPicked(null), setQuery(query), setRefused(error instanceof Error ? error.message : String(error))))
  }
  return (
    <Command loop shouldFilter={false} label="Message an agent" data-agent-picker onKeyDownCapture={(event) => picked !== null && event.key === 'Enter' && event.stopPropagation()}>
      <div className="flex items-center gap-1.5 border-b border-border px-3.5 py-2.5">
        <Search className="size-4 shrink-0 text-muted-foreground/70" />
        <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder="Message an agent" className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70" />
      </div>
      {refused !== null && <p className="px-4 pt-2 text-[13px] text-destructive">{refused}</p>}
      <Command.List className="command-menu-list">
        <div className="p-1.5">
          <Command.Empty className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</Command.Empty>
          {choices.map((each) => (
            <ReceiverRow key={each.id} choice={each} query={wanted} onPick={() => pick(each.id, () => (countPick({ kind: 'agent', id: each.id }), openDirect(each.id)))} />
          ))}
          {idle.map((each) => (
            <IdleRow key={idleKey(each)} agent={each} query={wanted} isPicked={picked?.key === idleKey(each)} onPick={() => pick(idleKey(each), () => startDirect(each.name, each.project))} />
          ))}
        </div>
      </Command.List>
    </Command>
  )
}
