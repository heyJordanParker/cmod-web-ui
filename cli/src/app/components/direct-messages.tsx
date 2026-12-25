import * as Dialog from '@radix-ui/react-dialog'
import { useNavigate, Link } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { ChevronRight, Ellipsis, Plus, Search, X } from 'lucide-react'
import { useState } from 'react'
import { choicesFor } from '../../shared/mentions.js'
import { closeDirect, openDirect, unreadDirects, useDms } from '../lib/dms.js'
import { useShown } from '../lib/pending.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { AgentTile, NamedTile } from './agent-look.js'
import { useDirectory, useMentionables } from './mention.js'
import { Underlined } from './message-box.js'
import { useFolded } from './sections.js'
import { ContextMenu, MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

const row = 'flex w-full min-w-0 items-center gap-2 rounded-control px-2.5 py-1 text-left text-muted-foreground hover:bg-accent hover:text-foreground'

/** Slack's section of direct messages: the agents the person added, and a row that adds one. */
export function DirectMessages({ openChannel, onNavigate }: { readonly openChannel: string | undefined; readonly onNavigate: () => void }) {
  const state = useDms()
  const [folded, fold] = useFolded('cmod-web-ui:folded-sections')
  const [isAdding, setAdding] = useState(false)
  const navigate = useNavigate()
  const unread = new Set(unreadDirects(state).map((each) => each.channel))
  const isFolded = folded.has('direct')
  const shown = state.directs.filter((each) => !each.isClosed)
  return (
    <section className="mb-3">
      <h2 className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-muted-foreground/70">
        <button type="button" onClick={() => fold('direct')} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
          <ChevronRight className={cn('size-3.5 shrink-0 transition-transform', !isFolded && 'rotate-90')} />
          <span className="truncate">Direct messages</span>
        </button>
      </h2>
      {!isFolded &&
        shown.map(({ channel, agent, name }) => {
          const close: Action = { label: 'Close conversation', icon: <X />, onSelect: () => (closeDirect(channel), openChannel === channel && void navigate({ to: '/board', search: { view: 'activity' } })) }
          return (
            <ContextMenu key={channel} items={[close]}>
              <div className={cn('group/direct relative')}>
                <Link to="/board" search={{ channel }} onClick={onNavigate} className={cn(row, openChannel === channel && 'bg-accent !text-foreground')}>
                  <AgentTile id={agent} size="row" />
                  <span className={cn('min-w-0 flex-1 truncate', unread.has(channel) && 'font-semibold text-foreground')}>{name}</span>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<button type="button" aria-label={`${name} options`} className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-0.5 text-muted-foreground opacity-0 group-hover/direct:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
                    <Ellipsis className="size-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end"><MenuActions items={[close]} /></DropdownMenuContent>
                </DropdownMenu>
              </div>
            </ContextMenu>
          )
        })}
      {!isFolded && (
        <button type="button" onClick={() => setAdding(true)} className={row}>
          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/8"><Plus className="size-3.5" /></span>
          Message an agent
        </button>
      )}
      <Dialog.Root open={isAdding} onOpenChange={setAdding}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content aria-describedby={undefined} className="command-menu fixed top-[12vh] left-1/2 z-50 w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
            <Dialog.Title className="sr-only">Message an agent</Dialog.Title>
            <AgentPicker onPick={(agent) => (setAdding(false), onNavigate(), void navigate({ to: '/board', search: { channel: openDirect(agent) } }))} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  )
}

function AgentPicker({ onPick }: { readonly onPick: (agent: { readonly id: string; readonly name: string }) => void }) {
  const [query, setQuery] = useState('')
  const names = useDirectory()
  const sessions = useMentionables()
  const picks = useShown(queries.picks()).data ?? {}
  const looks = useShown(queries.looks()).data
  const ran = new Set(Object.values(looks?.authors ?? {}))
  const agents = choicesFor(query, { names, sessions, channels: [], threads: [] } as never, new Date(), picks).filter((each) => each.kind === 'agent')
  const never = query === '' ? [] : (looks?.agents ?? []).filter((each, index) => !ran.has(index) && each.name.includes(query.toLowerCase()))
  return (
    <Command loop shouldFilter={false} label="Message an agent">
      <div className="flex items-center gap-1.5 border-b border-border px-3.5 py-2.5">
        <Search className="size-4 shrink-0 text-muted-foreground/70" />
        <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder="Message an agent" className="min-w-40 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70" />
      </div>
      <Command.List className="command-menu-list">
        <div className="p-1.5">
          <Command.Empty className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</Command.Empty>
          {agents.map((each) => (
            <Command.Item key={each.id} value={each.id} onSelect={() => (countPick({ kind: 'agent', id: each.id }), onPick({ id: each.id, name: each.label }))} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11">
              <AgentTile id={each.id} size="row" />
              <span className="min-w-0 truncate"><Underlined label={each.label} query={query} /></span>
              <span className="ml-auto min-w-0 shrink-0 truncate text-xs text-muted-foreground">{each.detail}</span>
            </Command.Item>
          ))}
          {never.map((each) => (
            <Command.Item key={`new ${each.name}`} value={`new ${each.name}`} onSelect={() => onPick({ id: `new_${each.name}`, name: each.name })} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] data-[selected=true]:bg-accent pointer-coarse:min-h-11">
              <NamedTile name={each.name} project={each.project} />
              <span className="min-w-0 truncate"><Underlined label={each.name} query={query} /></span>
              <span className="ml-auto text-xs text-muted-foreground">Not running</span>
            </Command.Item>
          ))}
        </div>
      </Command.List>
    </Command>
  )
}
