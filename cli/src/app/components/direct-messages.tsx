import * as Dialog from '@radix-ui/react-dialog'
import { useNavigate, Link } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { Bell, BellOff, Check, CheckCheck, Ellipsis, Plus, Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { choicesFor, mentionIdOf } from '../../shared/mentions.js'
import { closeDirect, markSeen, muteDirect, openDirect, unreadDirects, useDms } from '../lib/dms.js'
import { useDrafts } from '../lib/drafts.js'
import { useShown } from '../lib/pending.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { AgentTile, NamedTile } from './agent-look.js'
import { useDirectory, useMentionables } from './mention.js'
import { Underlined } from './message-box.js'
import { ContextMenu, MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

const row = 'flex w-full min-w-0 items-center gap-2 rounded-control px-2.5 py-1 text-left text-muted-foreground hover:bg-accent hover:text-foreground'

/** What the menu of a conversation holds, in the sidebar and over the conversation. */
export function useDirectItems(channel: string | undefined, onClosed: () => void): Action[] {
  const state = useDms()
  const direct = state.directs.find((each) => each.channel === channel)
  if (direct === undefined) return []
  const isMuted = direct.isMuted === true
  const isUnread = unreadDirects(state).includes(direct)
  const level = (label: string, muted: boolean): Action => ({ label, icon: isMuted === muted ? <Check /> : <span className="size-4" />, onSelect: () => muteDirect(direct.channel, muted) })
  return [
    { label: 'Mark as read', icon: <CheckCheck />, isDisabled: !isUnread, onSelect: () => markSeen(direct.channel) },
    { label: 'Notifications', icon: isMuted ? <BellOff /> : <Bell />, items: [level('Tags', false), level('Mute', true)] },
    null,
    { label: 'Close conversation', icon: <X />, onSelect: () => (closeDirect(direct.channel), onClosed()) },
  ]
}

function DirectLink({ channel, agent, name, isMuted, isHere, isUnread, onNavigate }: { readonly channel: string; readonly agent: string; readonly name: string; readonly isMuted: boolean; readonly isHere: boolean; readonly isUnread: boolean; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  const items = useDirectItems(channel, () => isHere && void navigate({ to: '/board', search: { view: 'activity' } }))
  return (
    <ContextMenu items={items}>
      <div className="group/direct relative">
        <Link to="/board" search={{ channel }} onClick={() => (onNavigate(), writeInDirect(channel))} className={cn(row, isHere && 'bg-accent !text-foreground')}>
          <AgentTile id={agent} size="row" />
          <span className={cn('min-w-0 flex-1 truncate', isMuted ? 'text-muted-foreground/50' : isUnread && 'font-semibold text-foreground')}>{name}</span>
          {isMuted && <BellOff aria-label="Muted" className="size-3 shrink-0 text-muted-foreground/50 group-hover/direct:invisible" />}
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger render={<button type="button" aria-label={`${name} options`} className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-0.5 text-muted-foreground opacity-0 group-hover/direct:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
            <Ellipsis className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end"><MenuActions items={items} /></DropdownMenuContent>
        </DropdownMenu>
      </div>
    </ContextMenu>
  )
}

/** The agents the person added, and a row that adds one. */
export function DirectMessages({ openChannel, isAdding, setAdding, onNavigate }: { readonly openChannel: string | undefined; readonly isAdding: boolean; readonly setAdding: (isAdding: boolean) => void; readonly onNavigate: () => void }) {
  const state = useDms()
  const navigate = useNavigate()
  const picked = useRef<string | null>(null)
  const unread = new Set(unreadDirects(state).map((each) => each.channel))
  return (
    <>
      {state.directs.filter((each) => !each.isClosed).map(({ channel, agent, name, isMuted }) => (
        <DirectLink key={channel} channel={channel} agent={agent} name={name} isMuted={isMuted === true} isHere={openChannel === channel} isUnread={unread.has(channel)} onNavigate={onNavigate} />
      ))}
      <button type="button" onClick={() => setAdding(true)} className={row}>
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/8"><Plus className="size-3.5" /></span>
        Message an agent
      </button>
      <Dialog.Root open={isAdding} onOpenChange={setAdding}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              if (picked.current === null) return
              event.preventDefault()
              picked.current = null
            }}
            className="command-menu fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
          >
            <Dialog.Title className="sr-only">Message an agent</Dialog.Title>
            <AgentPicker
              onPick={(agent) => {
                const channel = openDirect(agent)
                picked.current = channel
                void navigate({ to: '/board', search: { channel } })
                whenDrawn(channel, (box) => {
                  const typed = document.querySelector<HTMLInputElement>('[data-agent-picker] input')?.value ?? ''
                  const { drafts, write } = useDrafts.getState()
                  flushSync(() => {
                    if (typed !== '') write(`channel:${channel}`, (drafts[`channel:${channel}`]?.text ?? '') + typed)
                    setAdding(false)
                    onNavigate()
                  })
                  if (box !== null) takeCursor(box)
                })
              }}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

/** Puts the cursor in the box of a conversation once it is drawn, except on a phone, whose keyboard would cover it. */
const writeInDirect = (channel: string) => whenDrawn(channel, (box) => box !== null && takeCursor(box))

function takeCursor(box: HTMLElement): void {
  if (!matchMedia('(pointer: fine)').matches) return
  box.focus({ preventScroll: true })
  window.getSelection()?.selectAllChildren(box)
  window.getSelection()?.collapseToEnd()
}

function whenDrawn(channel: string, does: (box: HTMLElement | null) => void, tries = 60): void {
  const box = document.querySelector<HTMLElement>(`[data-draft="channel:${channel}"] .message-box[contenteditable]`)
  if (box !== null || tries === 0) return does(box)
  requestAnimationFrame(() => whenDrawn(channel, does, tries - 1))
}

function AgentPicker({ onPick }: { readonly onPick: (agent: { readonly id: string; readonly name: string }) => void }) {
  const [query, setQuery] = useState('')
  // After a pick, the field holds what the person types on, until the box of the conversation is there to take it.
  const [isPicked, setPicked] = useState(false)
  const pick = (agent: { readonly id: string; readonly name: string }) => (flushSync(() => (setPicked(true), setQuery(''))), onPick(agent))
  const names = useDirectory()
  const sessions = useMentionables()
  const picks = useShown(queries.picks()).data ?? {}
  const looks = useShown(queries.looks()).data
  const running = new Set(sessions.map((each) => looks?.authors[mentionIdOf(each)]))
  const agents = choicesFor(query, { names, sessions, channels: [], threads: [] } as never, new Date(), picks).filter((each) => each.kind === 'agent')
  const idle = (looks?.agents ?? []).filter((each, index) => !running.has(index) && each.name.toLowerCase().includes(query.trim().toLowerCase()) && !agents.some(({ label }) => label === each.name))
  return (
    <Command loop shouldFilter={false} label="Message an agent" data-agent-picker onKeyDownCapture={(event) => isPicked && event.key === 'Enter' && event.stopPropagation()}>
      <div className="flex items-center gap-1.5 border-b border-border px-3.5 py-2.5">
        <Search className="size-4 shrink-0 text-muted-foreground/70" />
        <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder="Message an agent" className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70" />
      </div>
      <Command.List className="command-menu-list">
        <div className="p-1.5">
          <Command.Empty className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</Command.Empty>
          {agents.map((each) => (
            <Command.Item key={each.id} value={each.id} onSelect={() => (countPick({ kind: 'agent', id: each.id }), pick({ id: each.id, name: each.label }))} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11">
              <AgentTile id={each.id} size="row" />
              <span className="min-w-0 truncate"><Underlined label={each.label} query={query} /></span>
              <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{each.detail}</span>
            </Command.Item>
          ))}
          {idle.map((each) => (
            <Command.Item key={`new ${each.project ?? ''} ${each.name}`} value={`new ${each.project ?? ''} ${each.name}`} onSelect={() => pick({ id: `new_${each.name}`, name: each.name })} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11">
              <NamedTile name={each.name} project={each.project} />
              <span className="min-w-0 truncate"><Underlined label={each.name} query={query} /></span>
              <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{each.project === null || each.project === undefined ? 'Not running' : `${each.project} · Not running`}</span>
            </Command.Item>
          ))}
        </div>
      </Command.List>
    </Command>
  )
}
