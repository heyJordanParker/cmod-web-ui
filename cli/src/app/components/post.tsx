import { useMutation } from '@tanstack/react-query'
import { AlarmClock, Bookmark, Check, Copy, CircleDot, Forward, Link2, MessageSquareText, Paperclip, Pencil, Quote, SmilePlus } from 'lucide-react'
import { Fragment, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { PostFiles, sizeOf } from '../lib/files.js'
import { attachmentHref, many, unplaced } from '../../shared/pictures.js'
import { PictureCarousel, PictureViewer } from './pictures.js'
import { threadLevels, type BoardMessage, type ThreadLevel } from '../../shared/board.js'
import { threadPath } from '../../shared/links.js'
import { ArtifactAttachment, Picture } from '../components/rich.js'
import { Button } from '../components/ui/button.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '../components/ui/menu.js'
import { Dialog, DialogPopup, DialogTitle } from '../components/ui/dialog.js'
import { type Action } from '../components/ui/context-menu.js'
import { bellOf, threadLevelNames, threadLevelsItem } from '../components/notification-settings.js'
import { remindChoices, useRemind } from '../components/remind.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from '../components/ui/tooltip.js'
import { cn } from '../lib/utils.js'
import { copyLinkTo } from '../lib/link.js'
import { AgentCard } from './agent-card.js'
import { AgentTile } from './agent-look.js'
import { useNames } from '../lib/names.js'
import { useAgentNames } from '../lib/directs.js'
import { actorsOf, agentOfActor, isYou, reactedLine, reactorsLine, youFirst } from '../../shared/reactions.js'
import { askForward } from '../lib/forward.js'
import { inboxAct, notifyAboutThread, react } from '../lib/thread-acts.js'
import { plainOf, withoutFrontMatter } from '../lib/text.js'

export const sessionId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/

function useSessionTitle(id: string): string {
  const sessions = useNames()
  if (!sessionId.test(id)) return id
  return plainOf(sessions.find((session) => session.id === id)?.title ?? '', []) || id.slice(0, 8)
}

export function useAuthor(message: BoardMessage): string {
  const title = useSessionTitle(message.author.name)
  return isPersonAuthor(message) ? 'Jordan' : title
}

const isPersonAuthor = (message: BoardMessage) => message.author.kind === 'person' || message.author.handle === 'person'

const hues = [20, 60, 100, 150, 200, 250, 290, 330]

const authorOf = (message: BoardMessage) => String(message.by.profile ?? message.author.handle)

export function Avatar({ message, name, size }: { readonly message: BoardMessage; readonly name: string; readonly size: 'tiny' | 'small' | 'large' }) {
  if (isPersonAuthor(message)) return <Initial name={name} isPerson size={size} />
  return (
    <AgentCard id={authorOf(message)} render={<span className="flex" />}>
      <AgentTile id={authorOf(message)} size={size} />
    </AgentCard>
  )
}

/** The writer's name over a post, which opens the card of an agent. */
export function AuthorName({ message, name }: { readonly message: BoardMessage; readonly name: string }) {
  const className = 'max-w-full truncate text-[15px] font-bold text-foreground'
  if (isPersonAuthor(message)) return <span className={className}>{name}</span>
  return <AgentCard id={authorOf(message)} render={<span className={`${className} hover:underline`} />}>{name}</AgentCard>
}

export function Initial({ name, isPerson, size }: { readonly name: string; readonly isPerson: boolean; readonly size: 'tiny' | 'small' | 'large' }) {
  const hue = hues[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % hues.length] ?? 250
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center font-semibold uppercase', size === 'large' ? 'size-8 rounded-lg text-[13px]' : size === 'tiny' ? 'size-4 rounded-full text-[9px]' : 'size-6 rounded-full text-[11px]', isPerson ? 'bg-primary text-primary-foreground' : 'text-white/90')}
      style={isPerson ? undefined : { backgroundColor: `oklch(0.42 0.09 ${hue})` }}
    >
      {name.slice(0, 1)}
    </span>
  )
}


export function useMessageActions(message: BoardMessage, thread: string) {
  const react = useReact(message)
  const mark = useMutation({ mutationFn: (does: 'unread') => inboxAct(message.id, does) })
  const remind = useRemind(thread)
  const [copied, setCopied] = useState(false)
  const copyLink = () => {
    copyLinkTo(threadPath(thread, { channel: message.channel, at: message.re === null ? undefined : message.id }))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }
  const settle = useMutation({ mutationFn: (does: 'done' | 'save' | 'unsave') => inboxAct(thread, does) })
  return { react, mark, settle, reminders: remindChoices(remind.mutate, thread), copied, copyLink }
}

export function messageItems({ react, mark, settle, reminders, copyLink }: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'settle' | 'reminders' | 'copyLink'>, message: BoardMessage, isOwn: boolean, onReply: (() => void) | undefined, onEdit: (() => void) | undefined, level: ThreadLevel = 'mentions', replyName = 'Reply in thread', onQuote?: () => void): Action[] {
  return [
    { label: 'React', icon: <SmilePlus />, items: Object.entries(glyphs).map(([emoji, glyph]) => ({ label: glyph, onSelect: () => react.mutate({ emoji, remove: false }) })) },
    ...(onReply === undefined ? [] : [{ label: replyName, icon: <MessageSquareText />, onSelect: onReply }]),
    ...(onQuote === undefined ? [] : [{ label: 'Quote', icon: <Quote />, onSelect: onQuote }]),
    { label: 'Forward', icon: <Forward />, onSelect: () => askForward(message) },
    { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
    { label: 'Snooze', icon: <AlarmClock />, items: reminders },
    ...(message.re === null
      ? [
          threadLevelsItem(message.id, level),
          { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
          { label: 'Done', icon: <Check />, onSelect: () => settle.mutate('done') },
        ]
      : []),
    null,
    { label: 'Copy link', icon: <Link2 />, onSelect: copyLink },
    { label: 'Copy text', icon: <Copy />, onSelect: () => void navigator.clipboard.writeText(withoutFrontMatter(message.text)) },
    ...(isOwn && onEdit !== undefined ? [{ label: 'Edit message', icon: <Pencil />, onSelect: onEdit }] : []),
  ]
}

export function useLongPress(onPress: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const isFired = useRef(false)
  const cancel = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }
  return {
    wasPressed: () => {
      const was = isFired.current
      isFired.current = false
      return was
    },
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        const target = event.target as HTMLElement
        const control = target.closest('a, button, input, textarea, [contenteditable=true]')
        if (event.pointerType !== 'touch' || target.closest('[data-quotable]') !== null || (control !== null && control !== event.currentTarget)) return
        isFired.current = false
        start.current = { x: event.clientX, y: event.clientY }
        cancel()
        timer.current = window.setTimeout(() => {
          timer.current = undefined
          isFired.current = true
          navigator.vibrate?.(10)
          onPress()
        }, 450)
      },
      onPointerMove: (event: PointerEvent) => {
        if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 8) cancel()
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onContextMenu: (event: MouseEvent) => {
        if (isFired.current || timer.current !== undefined) event.preventDefault()
      },
    },
  }
}

export const pressable = 'pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]'

export function MessageActions({ message, actions, level, isOwn, isSheetOpen, onSheetChange, onReply, replyName = 'Reply in thread', onEdit, onQuote }: { readonly onQuote?: (() => void) | undefined; readonly replyName?: string; readonly message: BoardMessage; readonly actions: ReturnType<typeof useMessageActions>; readonly level?: ThreadLevel | undefined; readonly isOwn: boolean; readonly isSheetOpen: boolean; readonly onSheetChange: (isOpen: boolean) => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }) {
  const { react, mark, copied, copyLink } = actions
  const action = (label: string, icon: ReactNode, onClick?: () => void) => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label={label} onClick={onClick} />}>{icon}</TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
  return (
    <>
      <div className="absolute -top-4 right-4 z-10 hidden items-center gap-0.5 rounded-lg border border-border bg-popover p-0.5 shadow-md group-hover:flex has-[[data-popup-open]]:flex">
        {quickReactions.map((emoji) => (
          <Fragment key={emoji}>{action(`React with :${emoji}:`, <span className="text-base leading-none">{glyphs[emoji]}</span>, () => react.mutate({ emoji, remove: false }))}</Fragment>
        ))}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="React" />} />}>
              <SmilePlus />
            </TooltipTrigger>
            <TooltipPopup>React</TooltipPopup>
          </Tooltip>
          <DropdownMenuContent align="end" className="flex-row">
            <div className="flex gap-0.5">
              {Object.entries(glyphs).map(([emoji, glyph]) => (
                <DropdownMenuItem key={emoji} onClick={() => react.mutate({ emoji, remove: false })} className="justify-center px-1.5 text-base">
                  {glyph}
                </DropdownMenuItem>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        {onReply !== undefined && action(replyName, <MessageSquareText />, onReply)}
        {onQuote !== undefined && action('Quote', <Quote />, onQuote)}
        {action('Forward', <Forward />, () => askForward(message))}
        {action('Mark unread', <CircleDot />, () => mark.mutate('unread'))}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Remind me about this" />} />}>
              <AlarmClock />
            </TooltipTrigger>
            <TooltipPopup>Remind me about this</TooltipPopup>
          </Tooltip>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Remind me about this</DropdownMenuLabel>
              {actions.reminders.map((each) => (
                <DropdownMenuItem key={each.label} onClick={each.onSelect}>
                  {each.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {action(copied ? 'Copied' : 'Copy link', copied ? <Check /> : <Link2 />, copyLink)}
        {isOwn && onEdit !== undefined && action('Edit message', <Pencil />, onEdit)}
      </div>
      <ActionSheet isOpen={isSheetOpen} message={message} isOwn={isOwn} level={level} actions={{ react, mark, reminders: actions.reminders, copyLink }} onClose={() => onSheetChange(false)} onReply={onReply} replyName={replyName} onEdit={onEdit} onQuote={onQuote} />
    </>
  )
}

/** A sheet that rises from the bottom of a phone. */
const sheetPopup = "fixed inset-x-0 bottom-0 gap-1 rounded-t-2xl rounded-b-none border-x-0 border-b-0 bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:translate-y-full data-starting-style:translate-y-full data-ending-style:scale-100 data-starting-style:scale-100 data-ending-style:opacity-100 data-starting-style:opacity-100"

const sheetItem = 'flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] active:bg-accent'

type SheetProps = { readonly onQuote?: (() => void) | undefined; readonly replyName: string; readonly message: BoardMessage; readonly level?: ThreadLevel | undefined; readonly isOwn: boolean; readonly actions: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'reminders' | 'copyLink'>; readonly onClose: () => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }

function ActionSheet({ isOpen, ...props }: SheetProps & { readonly isOpen: boolean }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && props.onClose()}>
      <DialogPopup
        variant="solid"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={false}
        className={sheetPopup}
      >
        <SheetRows {...props} />
      </DialogPopup>
    </Dialog>
  )
}

/** The rows of the sheet, which start over each time it opens. */
function SheetRows({ message, level = 'mentions', isOwn, actions, onClose, onReply, replyName, onEdit, onQuote }: SheetProps) {
  const [page, setPage] = useState<'remind' | 'notify'>()
  const then = (does: () => void) => () => {
    does()
    onClose()
  }
  return (
    <>
      <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-muted-foreground/30" aria-hidden />
      <DialogTitle className="sr-only">{page === 'remind' ? 'Snooze' : page === 'notify' ? 'Notifications' : 'Message actions'}</DialogTitle>
      {page === 'notify' ? (
        <>
          <div className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">Notifications</div>
          {threadLevels.map((each) => (
            <button key={each} type="button" aria-pressed={each === level} className={cn(sheetItem, 'justify-between')} onClick={then(() => void notifyAboutThread(message.id, each).catch(() => undefined))}>
              {threadLevelNames[each]} {each === level && <Check className="size-5 text-muted-foreground" />}
            </button>
          ))}
        </>
      ) : page === 'remind' ? (
        <>
          <div className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">Remind me about this</div>
          {actions.reminders.map((each) => (
            <button key={each.label} type="button" className={sheetItem} onClick={then(each.onSelect)}>
              {each.label}
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="flex justify-around px-1 pb-1">
            {Object.entries(glyphs).map(([emoji, glyph]) => (
              <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={then(() => actions.react.mutate({ emoji, remove: false }))} className="flex size-12 items-center justify-center rounded-full bg-accent text-2xl active:bg-foreground/15">
                {glyph}
              </button>
            ))}
          </div>
          {onReply !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onReply)}>
              <MessageSquareText className="size-5 text-muted-foreground" /> {replyName}
            </button>
          )}
          {onQuote !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onQuote)}>
              <Quote className="size-5 text-muted-foreground" /> Quote
            </button>
          )}
          <button type="button" className={sheetItem} onClick={then(() => askForward(message))}>
            <Forward className="size-5 text-muted-foreground" /> Forward
          </button>
          <button type="button" className={sheetItem} onClick={then(() => actions.mark.mutate('unread'))}>
            <CircleDot className="size-5 text-muted-foreground" /> Mark unread
          </button>
          <button type="button" className={sheetItem} onClick={() => setPage('remind')}>
            <AlarmClock className="size-5 text-muted-foreground" /> Remind me about this
          </button>
          {message.re === null && (
            <button type="button" className={sheetItem} onClick={() => setPage('notify')}>
              <span className="text-muted-foreground [&_svg]:size-5">{bellOf(level)}</span> Notifications
            </button>
          )}
          <button type="button" className={sheetItem} onClick={then(actions.copyLink)}>
            <Link2 className="size-5 text-muted-foreground" /> Copy link
          </button>
          <button type="button" className={sheetItem} onClick={then(() => void navigator.clipboard.writeText(withoutFrontMatter(message.text)))}>
            <Copy className="size-5 text-muted-foreground" /> Copy text
          </button>
          {isOwn && onEdit !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onEdit)}>
              <Pencil className="size-5 text-muted-foreground" /> Edit message
            </button>
          )}
        </>
      )}
    </>
  )
}

export function Attachments({ message }: { readonly message: BoardMessage }) {
  const attachments = unplaced(message.text, message.attachments)
  const [at, setAt] = useState(0)
  const [isOpen, setOpen] = useState(false)
  const open = (place: number) => {
    setAt(place)
    setOpen(true)
  }
  if (attachments.length === 0) return null
  const pictures = attachments.filter(({ type }) => type.startsWith('image/'))
  const isMany = pictures.length >= many
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      {isMany && <PictureCarousel pictures={pictures} at={at} onMove={setAt} onOpen={open} />}
      <PictureViewer pictures={pictures} open={isOpen} at={at} onMove={setAt} onOpenChange={setOpen} />
      {(isMany ? attachments.filter((each) => !pictures.includes(each)) : attachments).map((attachment) => {
        const href = attachmentHref(attachment.id)
        const isPdf = attachment.type === 'application/pdf' || /\.pdf$/i.test(attachment.name)
        if (attachment.type.startsWith('image/')) return <Picture key={attachment.id} href={href} name={attachment.name} onOpen={() => open(pictures.indexOf(attachment))} />
        if (isPdf || attachment.type === 'text/html' || /\.html?$/i.test(attachment.name)) return <ArtifactAttachment key={attachment.id} href={href} name={attachment.name} size={sizeOf(attachment.size)} isPdf={isPdf} />
        return (
          <a key={attachment.id} href={href} target="_blank" rel="noreferrer" className="flex w-fit max-w-full items-center gap-2 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            <Paperclip className="size-3.5 shrink-0" />
            <span className="truncate">{attachment.name}</span>
            <span className="shrink-0 text-muted-foreground/70">{sizeOf(attachment.size)}</span>
          </a>
        )
      })}
    </div>
  )
}

function useReact(message: BoardMessage) {
  return useMutation({ mutationFn: ({ emoji, remove }: { readonly emoji: string; readonly remove: boolean }) => react(message.id, emoji, !remove) })
}

export const glyphs: Readonly<Record<string, string>> = { thumbs_up: '👍', check: '✅', heart: '❤️', party: '🎉' }

/** The reactions the bar over a post gives in one press, as Slack's bar does. */
const quickReactions = ['thumbs_up', 'check'] as const

export function Reactions({ message }: { readonly message: BoardMessage }) {
  const react = useReact(message)
  const nameOf = useAgentNames()
  const [isSheetOpen, setSheetOpen] = useState<string>()
  const entries = Object.entries(message.reactions)
    .filter(([emoji]) => emoji !== 'eyes')
    .map(([emoji, value]) => ({ emoji, actors: youFirst(actorsOf(value)) }))
    .filter(({ actors }) => actors.length > 0)
  if (entries.length === 0) return null
  const namesOf = (actors: readonly string[]) => actors.map((actor) => (isYou(actor) ? 'You' : nameOf(agentOfActor(actor))))
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {entries.map(({ emoji, actors }) => (
        <ReactionButton key={emoji} emoji={emoji} count={actors.length} isMine={actors.some(isYou)} names={namesOf(actors)} onToggle={() => react.mutate({ emoji, remove: actors.some(isYou) })} onHold={() => setSheetOpen(emoji)} />
      ))}
      <AddReaction given={entries.filter(({ actors }) => actors.some(isYou)).map(({ emoji }) => emoji)} onPick={(emoji) => react.mutate({ emoji, remove: false })} />
      <ReactorsSheet entries={entries} namesOf={namesOf} open={isSheetOpen} onPick={setSheetOpen} />
    </div>
  )
}

const glyphOf = (emoji: string) => glyphs[emoji] ?? `:${emoji}:`

/** A reaction as Slack draws it: a press adds yours or takes it back, and pointing at it, or holding it on a phone, names who gave it. */
function ReactionButton({ emoji, count, isMine, names, onToggle, onHold }: { readonly emoji: string; readonly count: number; readonly isMine: boolean; readonly names: readonly string[]; readonly onToggle: () => void; readonly onHold: () => void }) {
  const hold = useLongPress(onHold)
  const said = reactedLine(names, emoji)
  return (
    <Tooltip>
      <TooltipTrigger
        delay={300}
        render={
          <button
            type="button"
            aria-label={said}
            aria-pressed={isMine}
            {...hold.handlers}
            onClick={(event) => {
              event.stopPropagation()
              if (!hold.wasPressed()) onToggle()
            }}
            className={cn(reactionPill, pressable, isMine ? 'border-primary/50 bg-primary/15 hover:bg-primary/20' : 'border-transparent bg-foreground/6 hover:border-border hover:bg-foreground/10')}
          />
        }
      >
        <span className="text-sm leading-none">{glyphOf(emoji)}</span>
        <span className={isMine ? 'font-medium text-primary' : 'text-muted-foreground'}>{count}</span>
      </TooltipTrigger>
      <TooltipPopup className="max-w-56">
        <span className="flex flex-col items-center gap-1.5 py-1.5 text-center">
          <span className="text-3xl leading-none">{glyphOf(emoji)}</span>
          <span>
            <span className="font-medium text-foreground">{reactorsLine(names)}</span>
            <span className="text-muted-foreground"> reacted with :{emoji}:</span>
          </span>
        </span>
      </TooltipPopup>
    </Tooltip>
  )
}

const reactionPill = 'inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs tabular-nums transition-colors'

/** Slack's button after the reactions, which adds one more. */
function AddReaction({ given, onPick }: { readonly given: readonly string[]; readonly onPick: (emoji: string) => void }) {
  const left = Object.entries(glyphs).filter(([emoji]) => !given.includes(emoji))
  if (left.length === 0) return null
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          delay={300}
          render={<DropdownMenuTrigger render={<button type="button" aria-label="Add reaction" onClick={(event) => event.stopPropagation()} className={cn(reactionPill, 'border-transparent bg-foreground/6 text-muted-foreground hover:border-border hover:bg-foreground/10 hover:text-foreground')} />} />}
        >
          <SmilePlus className="size-3.5" />
        </TooltipTrigger>
        <TooltipPopup>Add reaction</TooltipPopup>
      </Tooltip>
      <DropdownMenuContent align="start" className="flex-row">
        <div className="flex gap-0.5">
          {left.map(([emoji, glyph]) => (
              <DropdownMenuItem key={emoji} onClick={() => onPick(emoji)} className="justify-center px-1.5 text-base">
                {glyph}
              </DropdownMenuItem>
            ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type Reacted = { readonly emoji: string; readonly actors: readonly string[] }

/** Slack's sheet on a phone: each reaction on top, and who gave the one picked under it. */
function ReactorsSheet({ entries, namesOf, open, onPick }: { readonly entries: readonly Reacted[]; readonly namesOf: (actors: readonly string[]) => readonly string[]; readonly open: string | undefined; readonly onPick: (emoji: string | undefined) => void }) {
  const picked = entries.find(({ emoji }) => emoji === open) ?? entries[0]
  const names = picked === undefined ? [] : namesOf(picked.actors)
  return (
    <Dialog open={open !== undefined} onOpenChange={(isOpen) => !isOpen && onPick(undefined)}>
      <DialogPopup
        variant="solid"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={false}
        className={sheetPopup}
      >
        <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-muted-foreground/30" aria-hidden />
        <DialogTitle className="sr-only">Reactions</DialogTitle>
        <div className="flex gap-2 overflow-x-auto px-2 pb-2">
          {entries.map(({ emoji, actors }) => (
            <button key={emoji} type="button" aria-pressed={emoji === picked?.emoji} onClick={() => onPick(emoji)} className={cn('rounded-full border px-3 py-1 text-[15px]', emoji === picked?.emoji ? 'border-primary/50 bg-primary/10' : 'border-border')}>
              {glyphOf(emoji)} {actors.length}
            </button>
          ))}
        </div>
        <div className="max-h-[50dvh] overflow-y-auto">
          {picked?.actors.map((actor, at) => (
            <div key={actor} className="flex items-center gap-3 px-3 py-2.5 text-[15px]">
              {isYou(actor) ? <Initial name="Jordan" isPerson size="small" /> : <AgentTile id={agentOfActor(actor)} size="small" />}
              {names[at]}
            </div>
          ))}
        </div>
      </DialogPopup>
    </Dialog>
  )
}
