import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { Hash, Loader2, X } from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { BoardMessage } from '../../shared/board.js'
import { postableChannels } from '../../shared/home.js'
import type { Choice } from '../../shared/known.js'
import { directWith } from '../../shared/direct.js'
import { encodeMentions } from '../../shared/mentions.js'
import type { Audience } from '../../shared/skills.js'
import { isGuest, mustSignIn, NotSignedIn } from '../lib/account.js'
import { openDirect, startDirect } from '../lib/directs.js'
import { draftText, useDrafts } from '../lib/drafts.js'
import { closeForward, forward, forwardBox, useForwarded } from '../lib/forward.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { AgentTile, NamedTile } from './agent-look.js'
import { AskedDialog, Asking } from './asked.js'
import { useAttachments } from './attach.js'
import { Composer } from './composer.js'
import { IdleRow, idleKey, ReceiverRow, useReceivers } from './direct-messages.js'
import { useDirectory } from './mention.js'
import { useAuthor } from './post.js'
import { sourceOf } from '../lib/quoted.js'
import { Button } from './ui/button.js'
import { DialogFooter, DialogHeader, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Label } from './ui/label.js'

/** One a post is forwarded to. An agent no session runs as is started once the post is sent. */
type Picked = { readonly key: string; readonly name: string; readonly tile: ReactNode; /** Whose Skills the message can name. */ readonly audience: Audience; readonly channel: () => string | Promise<string> }

const pickedFrom = (choice: Choice): Picked => {
  const isChannel = choice.kind === 'channel'
  return {
    key: `${choice.kind}:${choice.id}`,
    name: choice.label,
    tile: isChannel ? <Hash className="size-3.5 shrink-0" /> : <AgentTile id={choice.id} size="chip" className="size-4" />,
    audience: isChannel ? { channel: choice.id } : { agent: choice.id, channel: directWith(choice.id) },
    channel: () => {
      countPick({ kind: isChannel ? 'channel' : 'agent', id: choice.id })
      return isChannel ? choice.id : openDirect(choice.id)
    },
  }
}

/** Campsite's row of where a post goes, at the top of the window: a chip for each, and the list of who matches under it while the person types. */
function To({ to, setTo, field }: { readonly to: readonly Picked[]; readonly setTo: (to: readonly Picked[]) => void; readonly field: React.RefObject<HTMLInputElement | null> }) {
  const [query, setQuery] = useState('')
  const [isListed, setListed] = useState(false)
  const channels = useQuery(queries.channels()).data
  const postable = useMemo(() => postableChannels(channels ?? []), [channels])
  const { choices, idle } = useReceivers(query, postable)
  const has = (key: string) => to.some((each) => each.key === key)
  const pick = (picked: Picked) => {
    setTo([...to, picked])
    setQuery('')
    setListed(false)
  }
  const rows = (kind: Choice['kind']) => choices.filter((each) => each.kind === kind && !has(`${each.kind}:${each.id}`)).map((each) => <ReceiverRow key={`${each.kind}:${each.id}`} choice={each} query={query} onPick={() => pick(pickedFrom(each))} />)
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Backspace' && query === '' && to.length > 0) setTo(to.slice(0, -1))
    else if (event.key === 'Escape' && isListed) (event.preventDefault(), event.stopPropagation(), setListed(false))
    else if (event.key === 'ArrowDown' && !isListed) (event.preventDefault(), event.stopPropagation(), setListed(true))
  }
  return (
    <Command loop shouldFilter={false} label="To" className="relative">
      <div className="flex min-h-10 cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-input bg-card px-2.5 py-1.5 focus-within:border-ring" onClick={() => field.current?.focus()}>
        {to.map((each) => (
          <span key={each.key} data-receiver={each.name} className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary/12 py-0.5 pr-0.5 pl-1.5 text-[13px] font-medium text-primary">
            {each.tile}
            <span className="truncate">{each.name}</span>
            <button type="button" aria-label={`Take out ${each.name}`} onClick={() => setTo(to.filter(({ key }) => key !== each.key))} className="rounded p-0.5 hover:bg-primary/20 pointer-coarse:p-1.5">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <Command.Input ref={field} value={query} onValueChange={(next) => (setQuery(next), setListed(next !== ''))} onKeyDown={onKeyDown} onBlur={() => setListed(false)} placeholder={to.length === 0 ? 'Agents and channels' : ''} className="min-w-24 flex-1 bg-transparent py-0.5 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70" />
      </div>
      {isListed && (
        <Command.List onPointerDown={(event) => event.preventDefault()} className="absolute inset-x-0 top-full z-10 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-2xl">
          <Command.Empty className="px-3 py-4 text-center text-[13px] text-muted-foreground">Nothing matches.</Command.Empty>
          {rows('agent')}
          {idle.map((each) => !has(idleKey(each)) && <IdleRow key={idleKey(each)} agent={each} query={query} onPick={() => pick({ key: idleKey(each), name: each.name, tile: <NamedTile name={each.name} project={each.project} size="chip" className="size-4" />, audience: {}, channel: () => startDirect(each.name, each.project) })} />)}
          {rows('channel')}
        </Command.List>
      )}
    </Command>
  )
}

/** What stands over the window while a person writes in it, such as the list of names and the bar of formats. */
const overWindow = '.suggestion-list, [data-quote-bar]'

function ForwardWindow({ post }: { readonly post: BoardMessage }) {
  const box = forwardBox(post.id)
  const navigate = useNavigate()
  const directory = useDirectory()
  const author = useAuthor(post)
  const attached = useAttachments(box)
  const field = useRef<HTMLInputElement>(null)
  // The message stands in the editor, as in Campsite, under what the person writes.
  useState(() => {
    const { drafts, write } = useDrafts.getState()
    const written = drafts[box]?.text ?? ''
    if (!written.includes(`@${post.id}</cite>`)) write(box, `${written.trimEnd()}\n> ${sourceOf(post, author)}`)
  })
  const [to, setTo] = useState<readonly Picked[]>([])
  const [isSending, setSending] = useState(false)
  const [refused, setRefused] = useState<string>()
  const send = async () => {
    if (to.length === 0 || isSending) return
    setSending(true)
    setRefused(undefined)
    try {
      if (isGuest()) await mustSignIn('post')
      const places = await Promise.all(to.map(async ({ name, channel }) => ({ name, channel: await channel() })))
      const draft = draftText(box)
      closeForward()
      void forward({ post, author, message: encodeMentions(draft, directory), draft, to: places, open: (search) => void navigate({ to: '/board', search }) })
    } catch (error) {
      setSending(false)
      if (!(error instanceof NotSignedIn)) setRefused(error instanceof Error ? error.message : String(error))
    }
  }
  return (
    <AskedDialog
      onOpenChange={(isOpen, { event, cancel }) => {
        if (isOpen) return
        // The message box took this Esc for its own list.
        if (event.defaultPrevented || (event.target instanceof Element && event.target.closest(overWindow) !== null)) return cancel()
        closeForward()
      }}
    >
      <DialogPopup initialFocus={field} className="max-w-2xl" closeButtonSize="icon-sm">
        <form
          data-forward={post.id}
          className="flex min-h-0 flex-col max-sm:pb-[env(safe-area-inset-bottom)]"
          onSubmit={(event) => {
            event.preventDefault()
            void send()
          }}
          onKeyDownCapture={(event) => {
            if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
            event.preventDefault()
            event.stopPropagation()
            void send()
          }}
        >
          <DialogHeader className="p-4 pb-3 sm:px-5">
            <DialogTitle className="text-base">Forward message</DialogTitle>
          </DialogHeader>
          <div className="flex min-h-0 flex-col gap-4 px-4 pb-4 sm:px-5">
            <div className="flex flex-col gap-1.5">
              {/* cmdk names its field itself, by the label it is given. */}
              <Label aria-hidden render={<span />} onClick={() => field.current?.focus()}>To</Label>
              <To to={to} setTo={setTo} field={field} />
            </div>
            <div role="group" aria-labelledby="forward-message" className="flex min-h-0 flex-col gap-1.5">
              <Label id="forward-message" render={<span />}>Message</Label>
              <Composer draft={box} placeholder="Add a message" audience={to[0]?.audience ?? { channel: post.channel }} className="max-h-[50dvh] min-h-28 text-[15px]" attached={attached} />
            </div>
            {refused !== undefined && <p role="alert" className="text-[13px] text-destructive">{refused}</p>}
          </div>
          <DialogFooter className="px-4 py-3 sm:px-5">
            <Button type="button" variant="outline" onClick={closeForward}>Cancel</Button>
            <Button type="submit" disabled={to.length === 0 || isSending}>
              {isSending && <Loader2 className="size-3.5 animate-spin" />}
              Forward
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </AskedDialog>
  )
}

/** The window that forwards a post, on every screen. */
export function ForwardHost() {
  const post = useForwarded((state) => state.post)
  return <Asking>{post !== null && <ForwardWindow key={post.id} post={post} />}</Asking>
}
