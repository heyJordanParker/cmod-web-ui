import * as Dialog from '@radix-ui/react-dialog'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { AlarmClock, Archive, ArrowLeft, CheckCheck, Ban, Bell, BellRing, Bookmark, Check, ChevronDown, Circle, CircleCheck, Copy, CircleDashed, CircleDot, CircleSlash, Ellipsis, Hand, Link2, ListFilter, Loader2, MessageSquareText, Paperclip, Pencil, Plus, Search, SmilePlus, Trash2, X } from 'lucide-react'
import { Fragment, memo, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { attachmentHref, unplaced } from '../../shared/pictures.js'
import { drawnNext, firstDrawn, isWhole, type Drawn } from '../../shared/drawn.js'
import { ownerOf, type BoardMessage, type BoardThread, type BoardThreads, type Rule, type Task } from '../../shared/board.js'
import { blockersText, isBlocked, isWaitingOnYou, waitingSince } from '../../shared/blockers.js'
import { threadPath } from '../../shared/links.js'
import { LinkOrigin } from '../components/file-preview.js'
import { EditedMenu } from '../components/post-versions.js'
import { SkillNames, useSkillsOf } from '../components/skill.js'
import { audienceOf, type Audience } from '../../shared/skills.js'
import { Markdown } from '../components/markdown.js'
import { AttachedFiles, useAttachments } from '../components/attach.js'
import { LabelButtons, LabelPills, useBoardPress } from '../components/label.js'
import { PressProvider } from '../components/press.js'
import { Reference, useMentionables, useOpenReference } from '../components/mention.js'
import { MessageBox } from '../components/message-box.js'
import { encodeMentions, nameOf, plainReferences, refsIn, timeChip, withLabels } from '../../shared/mentions.js'
import { askedIn, isFollowed } from '../../shared/activity.js'
import { labelDefinitions } from '../../shared/labels.js'
import { thinkingIn } from '../../shared/statuses.js'
import { ArtifactAttachment, ImageAttachment } from '../components/rich.js'
import { ChannelNameDialog, ConfirmDialog, useChannelActions } from '../components/channel-actions.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Input } from '../components/ui/input.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { Textarea } from '../components/ui/textarea.js'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/menu.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { useMarkChannelRead } from '../components/mark-all-read.js'
import { remindChoices, useRemind } from '../components/remind.js'
import { useLevelItems } from '../components/notification-settings.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from '../components/ui/tooltip.js'
import { api, read } from '../lib/api.js'
import { useDraft } from '../lib/drafts.js'
import { isLastSend, pendingMessage, sendKey, swappedReply, swappedThread, withoutReply, withoutThread, withReply, withThread, type Thread } from '../lib/send.js'
import { cn } from '../lib/utils.js'
import { sameRules, useFilterThreads, type Listed } from '../lib/filters.js'
import { copyLinkTo } from '../lib/link.js'
import { holdsStatuses } from '../lib/events.js'
import { useTyping } from '../lib/typing.js'
import { readAgain } from '../lib/lists.js'
import { useNames } from '../lib/names.js'
import { listedOf, queries, queryClient } from '../lib/query.js'
import { assignTo, cancelTask, changeLabels, inboxAct, unblockTask, type LabelChange } from '../lib/thread-acts.js'
import { keptScroll, useKeptScroll } from '../lib/useKeptScroll.js'
import { ago, clock } from '../lib/time.js'
import { titleOf, withoutFrontMatter } from '../lib/text.js'
import { boardRoute } from '../router.js'
import { homeChannel, isBoardHome, postableChannels } from '../../shared/home.js'
import { threadWidth, threadWidthBounds } from '../../shared/thread-width.js'
import { useResizeDrag } from '../hooks/useResizeDrag.js'
import { getLocalStorageItem, setLocalStorageItem } from '../hooks/useLocalStorage.js'
import { z } from 'zod'
import { Loading } from '../components/loading.js'
import { AnswerList, askingIn, choicesOf, withoutChoices, type Choice } from '../prototype/answers.js'
import { useSettings } from '../prototype/settings.js'

const isTry = (id: string) => id.startsWith('th_try_')

const refresh = () => readAgain(['board'])

const bodyOf = (text: string) => {
  const lines = withoutFrontMatter(text).split('\n')
  const first = lines.findIndex((line) => line.trim() !== '')
  return lines
    .slice(first + 1)
    .join('\n')
    .trim()
}

const isDone = (task: Task | undefined) => task !== undefined && ['completed', 'canceled', 'failed'].includes(task.state)

const stateNames: Readonly<Record<string, string>> = { ready: 'Ready', waiting: 'Waiting', claimed: 'In progress', blocked: 'Blocked', completed: 'Done', canceled: 'Canceled', failed: 'Failed' }

function StateIcon({ task }: { readonly task: Task | undefined }) {
  if (task === undefined) return <Circle className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Post" />
  if (isWaitingOnYou(task)) return <Hand className="size-3.5 shrink-0 text-needs" aria-label="Waiting on you" />
  const icon: Readonly<Record<string, ReactNode>> = {
    ready: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground" aria-label="Ready" />,
    waiting: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Waiting" />,
    claimed: <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" />,
    blocked: <CircleSlash className="size-3.5 shrink-0 text-destructive" aria-label="Blocked" />,
    completed: <Check className="size-3.5 shrink-0 text-working" aria-label="Done" />,
    canceled: <Ban className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Canceled" />,
    failed: <X className="size-3.5 shrink-0 text-destructive" aria-label="Failed" />,
  }
  return icon[task.state] ?? <Circle className="size-3.5 shrink-0 text-muted-foreground/70" />
}

const labelNames: Readonly<Record<string, string>> = { stage: 'Stage', owner: 'Owner', due: 'Due', goal: 'Goal', verdict: 'Verdict', status: 'Status', wake: 'Wakes' }

const labelOrder = ['stage', 'owner', 'due', 'goal', 'verdict', 'status']

const placeOf = (name: string) => (labelOrder.includes(name) ? labelOrder.indexOf(name) : labelOrder.length)

function LabelValue({ name, value }: { readonly name: string; readonly value: string }) {
  if (value === 'person') return <>Jordan</>
  if ((name === 'owner' || name === 'wake') && /^(?:ag_|[0-9a-f]{8})/.test(value)) return <Reference kind="agent" id={value} />
  if (name === 'goal') return <Reference kind="thread" id={value} />
  if (/^\d{4}-\d\d-\d\dT/.test(value) && !Number.isNaN(Date.parse(value))) return <span title={new Date(value).toLocaleString()}>{timeChip(value, new Date())}</span>
  return <>{['stage', 'verdict', 'status'].includes(name) ? value.charAt(0).toUpperCase() + value.slice(1) : value}</>
}

function LabelChip({ name, value, isLate = false, onRemove }: { readonly name: string; readonly value: string; readonly isLate?: boolean; readonly onRemove?: (() => void) | undefined }) {
  return (
    <span className="group/chip relative inline-flex max-w-full items-center gap-1.5 text-[13px]">
      <span className="shrink-0 text-muted-foreground">{labelNames[name] ?? name}</span>
      <span className={cn('min-w-0 truncate font-medium text-foreground', isLate && 'text-destructive')}>
        <LabelValue name={name} value={value} />
      </span>
      {onRemove !== undefined && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="absolute top-1/2 -right-4.5 -translate-y-1/2 text-muted-foreground/70 opacity-0 group-hover/chip:opacity-100 hover:text-destructive focus-visible:opacity-100 pointer-coarse:hidden">
          <X className="size-3" />
        </button>
      )}
    </span>
  )
}

function TaskState({ task }: { readonly task: Task }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold', isWaitingOnYou(task) ? 'bg-needs/15 text-needs' : 'bg-foreground/8 text-foreground')}>
      <StateIcon task={task} />
      {isWaitingOnYou(task) ? 'Waiting on you' : (stateNames[task.state] ?? task.state)}
    </span>
  )
}

const sessionId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/

function dayOf(at: string): string {
  const day = new Date(at)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return 'Today'
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', ...(day.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
}

function useSessionTitle(id: string): string {
  const sessions = useNames()
  if (!sessionId.test(id)) return id
  return sessions.find((session) => session.id === id)?.title || id.slice(0, 8)
}

export function useAuthor(message: BoardMessage): string {
  const title = useSessionTitle(message.author.name)
  return isPersonAuthor(message) ? 'Jordan' : title
}

const isPersonAuthor = (message: BoardMessage) => message.author.kind === 'person' || message.author.handle === 'person'

const hues = [20, 60, 100, 150, 200, 250, 290, 330]

const typingEvery = 3000

export function Avatar({ message, name, size }: { readonly message: BoardMessage; readonly name: string; readonly size: 'small' | 'large' }) {
  return <Initial name={name} isPerson={isPersonAuthor(message)} size={size} />
}

function Initial({ name, isPerson, size }: { readonly name: string; readonly isPerson: boolean; readonly size: 'small' | 'large' }) {
  const hue = hues[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % hues.length] ?? 250
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center font-semibold uppercase', size === 'large' ? 'size-8 rounded-lg text-[13px]' : 'size-6 rounded-full text-[11px]', isPerson ? 'bg-primary text-primary-foreground' : 'text-white/90')}
      style={isPerson ? undefined : { backgroundColor: `oklch(0.42 0.09 ${hue})` }}
    >
      {name.slice(0, 1)}
    </span>
  )
}

function WorkingRow({ name, isPerson, does }: { readonly name: string; readonly isPerson: boolean; readonly does: string }) {
  return (
    <div role="status" className="thinking-row flex items-center gap-2 px-4 py-2 md:px-5">
      <span className="w-9 shrink-0">
        <Initial name={name} isPerson={isPerson} size="large" />
      </span>
      <span className="min-w-0 truncate text-[15px] font-bold text-foreground">{name}</span>
      <span className="shrink-0 text-[15px] text-muted-foreground">is {does}…</span>
    </div>
  )
}

const ThinkingRow = ({ agent }: { readonly agent: string }) => <WorkingRow name={nameOf(agent, useNames())} isPerson={false} does="thinking" />

const TypingRows = ({ thread }: { readonly thread: string }) => useTyping(thread).map(({ actor, name }) => <WorkingRow key={actor} name={name} isPerson does="typing" />)

const shownLabel = (name: string, value: string) => name !== 'unread' && !name.includes('.') && value.length <= 32 && !sessionId.test(value)

function useReadMarks() {
  const marks = useQuery(queries.readMarks())
  return new Map((marks.data ?? []).map((mark) => [mark.thread, mark]))
}

export function useMark(thread: string) {
  return useMutation({ mutationFn: (does: 'read' | 'unread') => inboxAct(thread, does) })
}

function useMessageActions(message: BoardMessage, thread: string) {
  const react = useReact(message)
  const mark = useMark(thread)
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

function messageItems({ react, mark, settle, reminders, copyLink }: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'settle' | 'reminders' | 'copyLink'>, message: BoardMessage, isOwn: boolean, onReply: (() => void) | undefined, onEdit: (() => void) | undefined): Action[] {
  return [
    { label: 'React', icon: <SmilePlus />, items: Object.entries(glyphs).map(([emoji, glyph]) => ({ label: glyph, onSelect: () => react.mutate({ emoji, remove: false }) })) },
    ...(onReply === undefined ? [] : [{ label: 'Reply in thread', icon: <MessageSquareText />, onSelect: onReply }]),
    { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
    { label: 'Snooze', icon: <AlarmClock />, items: reminders },
    ...(message.re === null
      ? [
          { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
          { label: 'Done', icon: <CircleCheck />, onSelect: () => settle.mutate('done') },
        ]
      : []),
    null,
    { label: 'Copy link', icon: <Link2 />, onSelect: copyLink },
    { label: 'Copy text', icon: <Copy />, onSelect: () => void navigator.clipboard.writeText(withoutFrontMatter(message.text)) },
    ...(isOwn && onEdit !== undefined ? [{ label: 'Edit message', icon: <Pencil />, onSelect: onEdit }] : []),
  ]
}

function useLongPress(onPress: () => void) {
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
        if (event.pointerType !== 'touch' || (event.target as HTMLElement).closest('a, button, input, textarea, [contenteditable=true]') !== null) return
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

const pressable = 'pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]'

function MessageActions({ message, actions, isOwn, isSheetOpen, onSheetChange, onReply, onEdit }: { readonly message: BoardMessage; readonly actions: ReturnType<typeof useMessageActions>; readonly isOwn: boolean; readonly isSheetOpen: boolean; readonly onSheetChange: (isOpen: boolean) => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }) {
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
        {onReply !== undefined && action('Reply in thread', <MessageSquareText />, onReply)}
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
      {isSheetOpen && <ActionSheet message={message} isOwn={isOwn} actions={{ react, mark, reminders: actions.reminders, copyLink }} onClose={() => onSheetChange(false)} onReply={onReply} onEdit={onEdit} />}
    </>
  )
}

const sheetItem = 'flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] active:bg-accent'

function ActionSheet({ message, isOwn, actions, onClose, onReply, onEdit }: { readonly message: BoardMessage; readonly isOwn: boolean; readonly actions: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'reminders' | 'copyLink'>; readonly onClose: () => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }) {
  const [isReminding, setReminding] = useState(false)
  const then = (does: () => void) => () => {
    does()
    onClose()
  }
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} onOpenAutoFocus={(event) => event.preventDefault()} className="sheet fixed inset-x-0 bottom-0 z-50 flex flex-col gap-1 rounded-t-2xl border-t border-border bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] outline-none">
          <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-muted-foreground/30" aria-hidden />
          <Dialog.Title className="sr-only">{isReminding ? 'Snooze' : 'Message actions'}</Dialog.Title>
          {isReminding ? (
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
                  <MessageSquareText className="size-5 text-muted-foreground" /> Reply in thread
                </button>
              )}
              <button type="button" className={sheetItem} onClick={then(() => actions.mark.mutate('unread'))}>
                <CircleDot className="size-5 text-muted-foreground" /> Mark unread
              </button>
              <button type="button" className={sheetItem} onClick={() => setReminding(true)}>
                <AlarmClock className="size-5 text-muted-foreground" /> Remind me about this
              </button>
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const foldedMost = 2000

function foldedOf(text: string): string {
  if (text.length <= foldedMost) return text
  const paragraph = text.lastIndexOf('\n\n', foldedMost)
  const word = text.lastIndexOf(' ', foldedMost)
  return text.slice(0, paragraph > foldedMost / 2 ? paragraph : word > foldedMost / 2 ? word : foldedMost)
}

function Folded({ text, from, isSelected }: { readonly text: string; readonly from: BoardMessage; readonly isSelected: boolean }) {
  const [isWhole, setWhole] = useState(false)
  const folded = foldedOf(text)
  const isCut = folded.length < text.length
  const [overflows, setOverflows] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = box.current
    if (element === null) return
    const measure = () => setOverflows(element.scrollHeight > element.clientHeight + 2)
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    for (const child of element.children) watcher.observe(child)
    return () => watcher.disconnect()
  }, [])
  return (
    <>
      <div ref={box} className={cn('relative text-[15px] leading-[1.46668] text-foreground', !isWhole && 'max-h-[12lh] overflow-hidden')}>
        <LinkOrigin value={{ session: from.author.handle }}>
          <Markdown text={isWhole ? text : folded} from={from} />
        </LinkOrigin>
        {!isWhole && (overflows || isCut) && <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t to-transparent', isSelected ? 'from-[color-mix(in_oklab,var(--color-background),var(--color-primary)_8%)]' : 'from-background group-hover:from-[color-mix(in_oklab,var(--color-background),var(--color-foreground)_4%)]')} />}
      </div>
      {(overflows || isCut || isWhole) && (
        <button type="button" onClick={() => setWhole(!isWhole)} className="w-fit text-[13px] text-primary hover:underline">
          {isWhole ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}

const StreamMessage = memo(function StreamMessage({ each, isSelected, isUnread, openThread, showChannel }: { readonly each: Listed; readonly isSelected: boolean; readonly isUnread: boolean; readonly openThread: (id: string) => void; readonly showChannel: boolean }) {
  const onOpen = () => openThread(each.message.id)
  const { message, replies, last } = each
  const author = useAuthor(message)
  const waiting = isWaitingOnYou(message.task) ? (message.task?.blocked?.reason ?? '') : undefined
  const [isSheetOpen, setSheetOpen] = useState(false)
  const press = useLongPress(() => setSheetOpen(true))
  const actions = useMessageActions(message, message.id)
  const isOwn = message.by.actor === 'person'
  const { names } = useSkillsOf(message.text, audienceOf(message))
  return (
    <SkillNames value={names}>
    <ContextMenu items={messageItems(actions, message, isOwn, onOpen, undefined)} isTouchSheet>
    <div
      role="button"
      onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(message.id))}
      tabIndex={-1}
      data-thread={message.id}
      {...press.handlers}
      onClick={(event) => {
        if (press.wasPressed()) return
        if ((event.target as HTMLElement).closest('a, button, input, summary, [role=menu]') === null) onOpen()
      }}
      className={cn('group relative flex cursor-pointer gap-2 px-4 py-2 md:px-5', pressable, isSelected ? 'bg-primary/8' : 'hover:bg-foreground/4')}
    >
      <span className="mt-1 size-9 shrink-0 self-start">
        <Avatar message={message} name={author} size="large" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-[15px] font-bold text-foreground">{author}</span>
          {showChannel && <span className="truncate text-xs text-muted-foreground">#{message.channel}</span>}
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums" title={new Date(message.createdAt).toLocaleString()}>
            {clock(message.createdAt)}
          </span>
          {isUnread && <span className="size-2 shrink-0 self-center rounded-full bg-primary" aria-label="Unread" />}
        </div>
        <Folded text={withoutFrontMatter(message.text)} from={message} isSelected={isSelected} />
        {waiting !== undefined && (
          <p className="flex items-start gap-1.5 text-[13px] text-warning-foreground">
            <Hand className="mt-0.5 size-3.5 shrink-0" />
            <span className="line-clamp-3 min-w-0 [&_.prose-cmod]:inline [&_p]:inline">
              Waiting on you{waiting !== '' && <>: <Markdown text={waiting} /></>}
            </span>
          </p>
        )}
        <Attachments message={message} />
        <Reactions message={message} />
        {replies > 0 && (
          <button type="button" onClick={onOpen} className="-ml-1 flex w-fit items-center gap-2 rounded-md px-1 py-0.5 text-[13px] hover:bg-card">
            <span className="font-bold text-primary">
              {replies} {replies === 1 ? 'reply' : 'replies'}
            </span>
            {last !== undefined && last !== null && <span className="text-muted-foreground">Last reply {ago(last.createdAt)} ago</span>}
          </button>
        )}
      </div>
      <MessageActions message={message} actions={actions} isOwn={isOwn} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onReply={onOpen} />
    </div>
    </ContextMenu>
    </SkillNames>
  )
})

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

function Attachments({ message }: { readonly message: BoardMessage }) {
  const attachments = unplaced(message.text, message.attachments)
  if (attachments.length === 0) return null
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      {attachments.map((attachment) => {
        const href = attachmentHref(attachment.id)
        const isPdf = attachment.type === 'application/pdf' || /\.pdf$/i.test(attachment.name)
        if (attachment.type.startsWith('image/')) return <ImageAttachment key={attachment.id} href={href} name={attachment.name} />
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
  return useMutation({ mutationFn: ({ emoji, remove }: { readonly emoji: string; readonly remove: boolean }) => read(api.board.messages[':id'].react.$post({ param: { id: message.id }, json: { emoji, remove } })), onSettled: refresh })
}

export const glyphs: Readonly<Record<string, string>> = { thumbs_up: '👍', check: '✅', eyes: '👀', heart: '❤️', party: '🎉' }

const isMine = (value: unknown) => Array.isArray(value) && value.includes('person')

function Reactions({ message }: { readonly message: BoardMessage }) {
  const react = useReact(message)
  const entries = Object.entries(message.reactions)
  if (entries.length === 0) return null
  return (
    <div className="mt-1 flex items-center gap-1">
      {entries.map(([emoji, value]) => (
        <button key={emoji} type="button" onClick={() => react.mutate({ emoji, remove: isMine(value) })} className={cn('rounded-full border px-1.5 text-xs', isMine(value) ? 'border-primary/50 bg-primary/10' : 'border-border')}>
          {glyphs[emoji] ?? `:${emoji}:`} {Array.isArray(value) ? value.length : ''}
        </button>
      ))}
    </div>
  )
}

const noActions: readonly Action[] = []

const MessageView = memo(function MessageView({ message, thread, audience, isHighlighted = false, taskItems = noActions, about }: { readonly message: BoardMessage; readonly thread: string; readonly audience: Audience; readonly isHighlighted?: boolean; readonly taskItems?: readonly Action[]; readonly about?: ReactNode }) {
  const [editing, setEditing] = useState<string | null>(null)
  const edit = useMutation({
    mutationFn: (text: string) => read(api.board.messages[':id'].edit.$post({ param: { id: message.id }, json: { text } })),
    onSuccess: () => setEditing(null),
    onSettled: refresh,
  })
  const author = useAuthor(message)
  const [isSheetOpen, setSheetOpen] = useState(false)
  const press = useLongPress(() => editing === null && setSheetOpen(true))
  const actions = useMessageActions(message, thread)
  const isOwn = message.by.actor === 'person'
  const onEdit = () => setEditing(message.text)
  const boardPress = useBoardPress(message, thread)
  const { names } = useSkillsOf(message.text, audience)
  return (
    <SkillNames value={names}>
    <PressProvider value={boardPress}>
    <ContextMenu items={editing === null ? [...messageItems(actions, message, isOwn, undefined, onEdit), ...(taskItems.length > 0 ? [null, ...taskItems] : [])] : []} isTouchSheet>
    <div {...press.handlers} data-message-id={message.id} className={cn('group relative flex gap-2 px-4 py-2 hover:bg-foreground/4 md:px-5', isHighlighted && 'bg-needs/8 shadow-[inset_3px_0_0] shadow-needs hover:bg-needs/12', editing === null && pressable)}>
      <span className="mt-1 size-9 shrink-0 self-start">
        <Avatar message={message} name={author} size="large" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-[15px] font-bold text-foreground">{author}</span>
          <LabelPills message={message} />
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums" title={new Date(message.createdAt).toLocaleString()}>
            {clock(message.createdAt)}
          </span>
          {message.editedAt !== null && <EditedMenu id={message.id} />}
        </div>
        {about}
        {editing !== null ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              edit.mutate(editing)
            }}
          >
            <Textarea value={editing} onChange={(event) => setEditing(event.target.value)} rows={4} />
            {edit.isError && <p className="text-[13px] text-destructive">{edit.error.message}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={edit.isPending}>
                Save
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-[15px] leading-[1.46668] text-foreground">
            <LinkOrigin value={{ session: message.author.handle }}>
              <Markdown text={withoutFrontMatter(isTry(thread) ? withoutChoices(message.text) : message.text)} from={message} />
            </LinkOrigin>
          </div>
        )}
        {!isTry(thread) && <LabelButtons message={message} />}
        <Attachments message={message} />
        <Reactions message={message} />
      </div>
      {editing === null && <MessageActions message={message} actions={actions} isOwn={isOwn} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onEdit={onEdit} />}
    </div>
    </ContextMenu>
    </PressProvider>
    </SkillNames>
  )
})

function LabelEditor({ message }: { readonly message: BoardMessage }) {
  const [adding, setAdding] = useState<string | null>(null)
  const label = useMutation({
    mutationFn: (change: LabelChange) => changeLabels(message.id, change),
    onSuccess: () => setAdding(null),
  })
  const assign = useMutation({
    mutationFn: (to: string | null) => assignTo(message.id, to),
    onSuccess: () => setAdding(null),
  })
  const owner = ownerOf(message)
  const task = message.task
  const labels = Object.entries(message.labels)
    .filter(([name]) => name !== 'board.task' && name !== 'owner' && labelDefinitions[name] === undefined)
    .concat(owner === undefined ? (message.labels['owner'] === undefined ? [] : [['owner', message.labels['owner']]]) : [['owner', owner]])
    .toSorted(([a], [b]) => placeOf(a) - placeOf(b))
  const removerOf = (name: string) => {
    if (name === 'owner' && owner !== undefined) return task?.for == null ? undefined : () => assign.mutate(null)
    return name.startsWith('board.') ? undefined : () => label.mutate({ unset: [name] })
  }
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-1.5 py-1 pointer-coarse:gap-x-5">
      {task !== undefined && <TaskState task={task} />}
      {labels.map(([name, value]) => (
        <LabelChip key={name} name={name} value={value} isLate={name === 'due' && !(task !== undefined && isDone(task)) && Date.parse(value) < Date.now()} onRemove={removerOf(name)} />
      ))}
      {adding === null ? (
        <button type="button" onClick={() => setAdding('')} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground/70 hover:text-foreground">
          <Plus className="size-3" /> Label
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const [name = '', ...rest] = adding.split('=')
            const value = rest.join('=').trim()
            if (name.trim() === '' || rest.length === 0) return
            if (name.trim() === 'owner' && owner !== undefined) assign.mutate(value === '' ? null : value)
            else label.mutate({ set: { [name.trim()]: value } })
          }}
        >
          <Input nativeInput size="sm" aria-label="Label" autoFocus value={adding} onChange={(event) => setAdding(event.target.value)} onBlur={() => adding === '' && setAdding(null)} placeholder="stage=review" className="w-40 sm:text-[12px]" />
        </form>
      )}
      {label.isError && <span className="text-xs text-destructive">{label.error.message}</span>}
      {assign.isError && <span className="text-xs text-destructive">{assign.error.message}</span>}
    </div>
  )
}

function WaitingCard({ task, thread }: { readonly task: Task; readonly thread: BoardThread }) {
  const asked = refsIn(task.blocked?.reason ?? '').find((ref) => ref.kind === 'thread')?.id ?? askedIn(task, waitingSince(task), [thread.message, ...thread.replies])?.id
  const here = [thread.message, ...thread.replies].find((each) => each.id === asked)
  const elsewhere = useQuery({ ...queries.post(asked ?? ''), enabled: isWaitingOnYou(task) && asked !== undefined && here === undefined })
  const question = here ?? elsewhere.data?.post
  const open = useOpenReference()
  const isYours = isWaitingOnYou(task)
  if (isYours && asked === thread.message.id) return null
  return (
    <div className={cn('rounded-lg border px-3 py-2', isYours ? 'border-needs/40 bg-needs/5' : 'border-border bg-card')}>
      <div className={cn('mb-0.5 text-xs font-semibold', isYours ? 'text-needs' : 'text-muted-foreground')}>{isYours ? 'The question for you' : `Waits on ${task.blocked?.kind ?? ''}`.trim()}</div>
      {isYours && question !== undefined && asked !== undefined ? (
        <button type="button" onClick={() => open(asked)} className="flex w-full flex-col gap-1 text-left">
          <span className="line-clamp-4 text-[14px] leading-normal text-foreground">
            <PlainText message={question} />
          </span>
          <span className="text-[13px] font-medium text-primary">Go to the question</span>
        </button>
      ) : (
        <div className="text-[14px] text-foreground">
          <Markdown text={blockersText(task)} />
        </div>
      )}
    </div>
  )
}

function PlainText({ message }: { readonly message: BoardMessage }) {
  const sessions = useNames()
  return <>{plainReferences(withLabels(withoutFrontMatter(message.text), message.references), sessions).replace(/^#+\s+/gm, '').replace(/\[!\w+\]/g, '').replace(/[*`>]/g, '').replace(/^@\S+\s+/, '').replace(/\s+/g, ' ').trim()}</>
}

/** What Activity adds to an open thread: its row's buttons, and the way to the next row. */
export type InActivity = { readonly buttons: ReactNode; readonly onNext: () => void }

function ThreadPane({ id, onClose, inbox }: { readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity | undefined }) {
  const thread = useQuery(queries.thread(id))
  const mark = useMark(id)
  const marks = useQuery(queries.readMarks())
  const { at } = useSearch({ strict: false })
  const openedBy = (known: { readonly unreadFrom?: string | null | undefined; readonly message?: string | null | undefined } | undefined) => ({ id, unreadFrom: known?.unreadFrom ?? null, message: at ?? known?.message ?? null })
  const [opened, setOpened] = useState(() => (marks.data === undefined ? null : openedBy(marks.data.find((each) => each.thread === id))))
  const isRead = thread.data !== undefined && !(thread.isPlaceholderData && listedOf(id)?.replies !== 0)
  const replyCount = isRead ? thread.data.replies.length : undefined
  useEffect(() => {
    if (marks.data === undefined || opened?.id === id) return
    setOpened(openedBy(marks.data.find((each) => each.thread === id)))
  }, [id, marks.data])
  useEffect(() => {
    if (replyCount !== undefined && opened?.id === id) mark.mutate('read')
  }, [id, replyCount, opened])
  const [canceling, setCanceling] = useState<string | null>(null)
  const unblock = useMutation({ mutationFn: () => unblockTask(id) })
  const cancel = useMutation({ mutationFn: (reason: string) => cancelTask(id, reason), onSuccess: () => setCanceling(null) })
  const highlighted = at ?? (opened?.id === id ? opened.message : null)
  const target = at ?? (opened?.id === id ? (opened.message ?? opened.unreadFrom) : null)
  const scroller = useRef<HTMLDivElement>(null)
  const place = `thread ${id} ${at ?? ''}`
  const isPinned = useRef([null, 'end'].includes(keptScroll(place)))
  const isPartFirst = useRef(isPinned.current).current
  const targetAt = thread.data?.replies.findIndex((each) => each.id === target) ?? -1
  const [grown, setGrown] = useState<Drawn>()
  const count = replyCount ?? 0
  const drawn = grown ?? (isPartFirst ? firstDrawn(count, target === id ? 0 : targetAt === -1 ? undefined : targetAt) : { from: 0, to: count })
  useEffect(() => {
    if (replyCount === undefined || opened === null || isWhole(drawn, replyCount)) return
    const frame = requestAnimationFrame(() => startTransition(() => setGrown(drawnNext(drawn, replyCount))))
    return () => cancelAnimationFrame(frame)
  }, [drawn.from, drawn.to, replyCount, opened])
  useKeptScroll(scroller, place, {
    isReady: replyCount !== undefined && (at !== undefined || opened?.id === id),
    start: (element) => {
      const marked = target === null ? null : element.querySelector(`[data-message-id="${CSS.escape(target)}"]`)
      isPinned.current = marked === null
      if (marked === null) element.scrollTop = element.scrollHeight
      else marked.scrollIntoView({ block: marked.clientHeight > element.clientHeight ? 'start' : 'center' })
    },
  })
  const isShown = thread.data !== undefined
  const first = thread.data?.message
  const audience = useMemo(() => (first === undefined ? {} : audienceOf(first)), [first])
  useEffect(() => {
    const element = scroller.current
    const content = element?.firstElementChild
    if (element == null || content == null) return
    const pin = new ResizeObserver(() => {
      if (isPinned.current) element.scrollTop = element.scrollHeight
    })
    pin.observe(element)
    pin.observe(content)
    return () => pin.disconnect()
  }, [isShown])
  if (thread.isPending || thread.isError)
    return (
      <>
        <ThreadBar id={id} onClose={onClose} buttons={inbox?.buttons} />
        {thread.isError ? <div className="flex flex-1 items-center justify-center px-6 text-destructive">{thread.error.message}</div> : <Loading shape="posts" />}
      </>
    )
  const { message, replies } = thread.data
  const task = message.task
  const taskItems: Action[] =
    task === undefined || isDone(task)
      ? []
      : [...(isBlocked(task) ? [{ label: 'Unblock', icon: <Circle />, onSelect: () => unblock.mutate() }] : []), { label: 'Cancel the task', icon: <Ban />, isDestructive: true, onSelect: () => setCanceling('') }]
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThreadBar id={id} message={message} taskItems={taskItems} onClose={onClose} buttons={inbox?.buttons} />
      <div
        ref={scroller}
        onScroll={(event) => {
          const element = event.currentTarget
          isPinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48
        }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className={cn('mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 md:px-8', !isRead && 'invisible')}>
          {unblock.isError && <p className="text-[13px] text-destructive">{unblock.error.message}</p>}
          <div className="-mx-4 md:-mx-8">
            <MessageView message={message} thread={id} audience={audienceOf(message)} isHighlighted={message.id === highlighted} taskItems={taskItems} about={
              <>
                <LabelEditor message={message} />
                {task !== undefined && isBlocked(task) && <div className="pb-1"><WaitingCard task={task} thread={thread.data} /></div>}
                {(task?.result != null || task?.reason != null) && (
                  <div className="mb-1 rounded-lg border border-border bg-card px-3 py-2 text-[14px]">
                    <div className="mb-0.5 text-xs font-semibold text-muted-foreground">{task.state === 'completed' ? 'Result' : 'Reason'}</div>
                    <Markdown text={task.result ?? task.reason ?? ''} />
                  </div>
                )}
              </>
            } />
            {replies.length > 0 && (
              <div className="flex items-center gap-3 px-5 py-2 text-[13px] text-muted-foreground">
                <span>
                  {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            )}
            {replies.slice(drawn.from, drawn.to).map((each) => (
              <Fragment key={each.id}>
                {each.id === opened?.unreadFrom && opened.id === id && (
                  <div role="separator" aria-label="New" className="flex items-center gap-2 px-5 py-1 text-xs font-bold text-destructive">
                    <span className="h-px flex-1 bg-destructive/60" />
                    New
                  </div>
                )}
                <MessageView message={each} thread={id} audience={audience} isHighlighted={each.id === highlighted} />
              </Fragment>
            ))}
            {(thread.isFetchedAfterMount || holdsStatuses(thread.dataUpdatedAt)) && thinkingIn(thread.data.statuses).map((agent) => <ThinkingRow key={agent} agent={agent} />)}
            <TypingRows thread={id} />
          </div>
          <div id="thread-end" />
        </div>
      </div>
      <ThreadComposer key={id} id={id} asking={isTry(id) ? askingIn([message, ...replies]) : undefined} channel={message.channel} task={task} audience={audienceOf(message)} onSend={() => (isPinned.current = true)} onNext={inbox?.onNext} />
      <Dialog.Root open={canceling !== null} onOpenChange={(open) => !open && setCanceling(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed top-1/3 left-1/2 z-50 flex w-[min(440px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <Dialog.Title className="font-semibold">Cancel this task?</Dialog.Title>
            <Dialog.Description className="text-muted-foreground">The thread stays. Its task closes as canceled with your reason.</Dialog.Description>
            <Input nativeInput aria-label="Reason" autoFocus value={canceling ?? ''} onChange={(event) => setCanceling(event.target.value)} placeholder="Why it is dropped" />
            {cancel.isError && <p className="text-[13px] text-destructive">{cancel.error.message}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close className="rounded-md border border-border px-3 py-1.5 hover:bg-accent">Keep it</Dialog.Close>
              <button type="button" disabled={(canceling ?? '').trim() === '' || cancel.isPending} onClick={() => cancel.mutate(canceling ?? '')} className="rounded-md bg-destructive px-3 py-1.5 font-medium text-white disabled:opacity-40">
                Cancel the task
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

function ThreadComposer({ id, asking, channel, task, audience, onSend, onNext }: { readonly id: string; readonly asking: BoardMessage | undefined; readonly channel: string; readonly task: BoardMessage['task']; readonly audience: Audience; readonly onSend: () => void; readonly onNext?: (() => void) | undefined }) {
  const { text, setText, clear } = useDraft(`thread:${id}`)
  const sessions = useMentionables()
  const attached = useAttachments()
  const queryKey = ['board', 'thread', id]
  const typedAt = useRef(0)
  const isNextAsked = useRef(false)
  const type = (next: string) => {
    setText(next)
    if (Date.now() - typedAt.current < typingEvery) return
    typedAt.current = Date.now()
    read(api.board.threads[':id'].typing.$post({ param: { id } })).catch((error: unknown) => console.error(`cmod-web-ui could not tell the Board you type in ${id}: ${error instanceof Error ? error.message : String(error)}`))
  }
  const reply = useMutation({
    mutationKey: sendKey(id),
    mutationFn: ({ body }: { readonly body: { readonly text: string; readonly attachments?: string[] }; readonly draft: string; readonly isQuick?: boolean }) => read(api.board.threads[':id'].replies.$post({ param: { id }, json: body })),
    onMutate: async ({ body, isQuick }) => {
      await queryClient.cancelQueries({ queryKey })
      const pending = pendingMessage(channel, id, body.text)
      queryClient.setQueryData<Thread>(queryKey, (thread) => withReply(thread, pending))
      if (isQuick !== true) clear()
      return pending.id
    },
    onError: (_error, { draft }, pending) => {
      if (pending !== undefined) queryClient.setQueryData<Thread>(queryKey, (thread) => withoutReply(thread, pending))
      setText(draft)
    },
    onSuccess: (saved, { isQuick }, pending) => {
      queryClient.setQueryData<Thread>(queryKey, (thread) => swappedReply(thread, pending, saved))
      if (isQuick !== true) attached.clear()
    },
    onSettled: () => {
      if (isLastSend(id)) void queryClient.invalidateQueries({ queryKey })
      void readAgain(['board', 'inbox'])
    },
  })
  const { settings } = useSettings()
  const choices = useMemo(() => (asking === undefined ? [] : choicesOf(asking)), [asking])
  const [pickedAt, setPickedAt] = useState<number | null>(null)
  const [isUnfolded, setUnfolded] = useState(false)
  const [isFocused, setFocused] = useState(false)
  const isTouch = matchMedia('(pointer: coarse)').matches
  const isTyping = text !== '' || (isTouch && isFocused)
  useEffect(() => {
    if (!isTyping) setUnfolded(false)
  }, [isTyping])
  const isButton = choices.length === 1 && settings.approve === 'button'
  const isListed = choices.length > 0 && !isButton && !(isTyping && settings.typing === 'hide')
  const at = isListed && text === '' && pickedAt !== null && pickedAt < choices.length ? pickedAt : null
  const pick = ({ label }: Choice, isNext = false) => {
    setPickedAt(null)
    onSend()
    reply.mutate({ body: { text: `@[${asking?.by.actor}] ${label}` }, draft: text, isQuick: true }, isNext && onNext !== undefined ? { onSuccess: onNext } : {})
  }
  const onKeys = (event: React.KeyboardEvent) => {
    if (!isListed || text !== '' || event.nativeEvent.isComposing || (event.target as HTMLElement).closest('[data-message-box]') === null) return
    const taken = () => (event.preventDefault(), event.stopPropagation())
    const digit = settings.numbers && !event.metaKey && !event.ctrlKey && !event.altKey ? Number(event.key) : Number.NaN
    if (event.key === 'ArrowUp') {
      taken()
      const recommended = choices.findIndex((each) => each.isRecommended)
      setPickedAt(at === null ? (settings.start === 'last' ? choices.length - 1 : Math.max(recommended, 0)) : Math.max(at - 1, 0))
    } else if (at !== null && event.key === 'ArrowDown') {
      taken()
      setPickedAt(at === choices.length - 1 ? null : at + 1)
    } else if (at !== null && event.key === 'Escape') {
      taken()
      setPickedAt(null)
    } else if (at !== null && event.key === 'Enter' && !event.shiftKey) {
      taken()
      pick(choices[at]!, event.metaKey || event.ctrlKey)
    } else if (choices.length > 1 && digit >= 1 && digit <= choices.length) {
      taken()
      pick(choices[digit - 1]!)
    } else if (event.key.length === 1) setPickedAt(null)
  }
  return (
    <form
      data-draft={`thread:${id}`}
      onKeyDownCapture={(event) => {
        isNextAsked.current = event.key === 'Enter' && (event.metaKey || event.ctrlKey)
        onKeys(event)
      }}
      onFocus={(event) => setFocused(event.target.closest('[data-message-box]') !== null)}
      onBlur={() => setFocused(false)}
      className="shrink-0 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (!attached.canSend(text)) return
        onSend()
        const isNext = (event.nativeEvent as SubmitEvent).submitter === null && isNextAsked.current
        reply.mutate({ body: attached.body(encodeMentions(text, sessions)), draft: text }, isNext && onNext !== undefined ? { onSuccess: onNext } : {})
      }}
    >
      <div {...attached.zone} className={cn('mx-auto flex max-w-3xl flex-col rounded-xl border border-input bg-card focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
        {isListed && <AnswerList choices={choices} at={at} isFolded={isTyping && !isUnfolded && settings.typing === 'fold'} settings={settings} onUnfold={() => setUnfolded(true)} onPick={(choice) => pick(choice)} />}
        <div className="flex flex-col gap-2 p-2">
        <MessageBox value={text} onChange={type} placeholder={isWaitingOnYou(task) ? 'Answer the question' : 'Reply in the thread'} audience={audience} />
        <AttachedFiles attached={attached} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground/70">{reply.isError ? <span className="text-destructive">{reply.error.message}</span> : <span className="pointer-coarse:hidden">{at !== null ? '↵ sends this answer · Esc goes back to typing' : isListed && text === '' ? '↑ quick answers · ↵ sends · ⇧↵ new line' : '↵ sends · ⇧↵ new line'}</span>}</span>
          <div className="flex gap-2">
          {isButton && (
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => pick(choices[0]!)} className="press rounded-md border border-input px-3 py-1 text-[13px] font-medium">
              {choices[0]!.label}
            </button>
          )}
          <button type="submit" disabled={!attached.canSend(text) || reply.isPending} className="press flex items-center gap-1.5 rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
            {reply.isPending && <Loader2 className="size-3.5 animate-spin" />}
            Reply
          </button>
          </div>
        </div>
        </div>
      </div>
    </form>
  )
}

function ChannelComposer({ channel, onPosted }: { readonly channel: string; readonly onPosted: (id: string) => void }) {
  const { text, setText, clear } = useDraft(`channel:${channel}`)
  const sessions = useMentionables()
  const attached = useAttachments()
  const queryKey = ['board', 'threads', [channel], []]
  const post = useMutation({
    mutationKey: sendKey(channel),
    mutationFn: ({ body }: { readonly body: { readonly text: string; readonly attachments?: string[] }; readonly draft: string }) => read(api.board.threads.$post({ json: { channel, ...body } })),
    onMutate: async ({ body }) => {
      await queryClient.cancelQueries({ queryKey })
      const pending = pendingMessage(channel, null, body.text)
      queryClient.setQueryData<BoardThreads>(queryKey, (listing) => withThread(listing, pending))
      clear()
      return pending.id
    },
    onError: (_error, { draft }, pending) => {
      if (pending !== undefined) queryClient.setQueryData<BoardThreads>(queryKey, (listing) => withoutThread(listing, pending))
      setText(draft)
    },
    onSuccess: (saved, _sent, pending) => {
      queryClient.setQueryData<BoardThreads>(queryKey, (listing) => swappedThread(listing, pending, saved))
      attached.clear()
      onPosted(saved.id)
    },
    onSettled: () => {
      void readAgain(['board', 'inbox'])
    },
  })
  return (
    <form
      className="shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (attached.canSend(text)) post.mutate({ body: attached.body(encodeMentions(text, sessions)), draft: text })
      }}
      data-draft={`channel:${channel}`}
    >
      <div {...attached.zone} className={cn('flex flex-col gap-2 rounded-xl border border-input bg-card p-2 focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
        <MessageBox value={text} onChange={setText} placeholder={`New thread in #${channel}. The first line is its title.`} audience={{ channel }} />
        <AttachedFiles attached={attached} />
        {post.isError && <p className="px-1.5 text-[13px] text-destructive">{post.error.message}</p>}
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground/70 pointer-coarse:hidden">↵ posts · ⇧↵ new line</span>
          <button type="submit" disabled={!attached.canSend(text) || post.isPending} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
            Post
          </button>
        </div>
      </div>
    </form>
  )
}

const homeChannelKey = 'cmod-web-ui:home-channel'

function BoardHome() {
  const navigate = useNavigate({ from: '/board' })
  const channels = useQuery(queries.channels())
  const postable = postableChannels(channels.data ?? [])
  const [picked, setPicked] = useState(() => localStorage.getItem(homeChannelKey))
  const channel = homeChannel(postable, picked)
  const { text, setText, clear } = useDraft('home')
  const sessions = useMentionables()
  const attached = useAttachments()
  const post = useMutation({
    mutationKey: sendKey(channel),
    mutationFn: ({ body }: { readonly body: { readonly text: string; readonly attachments?: string[] }; readonly draft: string }) => read(api.board.threads.$post({ json: { channel, ...body } })),
    onMutate: () => clear(),
    onError: (_error, { draft }) => setText(draft),
    onSuccess: (message) => {
      localStorage.setItem(homeChannelKey, channel)
      attached.clear()
      void navigate({ search: { channel, thread: message.id } })
    },
    onSettled: refresh,
  })
  const canPost = attached.canSend(text) && channel !== '' && !post.isPending
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-medium">New message</h1>
      </Header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[12vh]">
        <form
          data-draft="home"
          className="flex w-full max-w-2xl flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (canPost) post.mutate({ body: attached.body(encodeMentions(text, sessions)), draft: text })
          }}
        >
          <h2 className="text-center text-2xl font-semibold tracking-tight">Post to the Board</h2>
          <div {...attached.zone} className={cn('flex flex-col gap-2 rounded-2xl border border-input bg-card px-2 pt-2 pb-2 shadow-sm focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
            <MessageBox value={text} onChange={setText} placeholder="Write a message. The first line is its title." audience={{ channel }} />
            <AttachedFiles attached={attached} />
            {post.isError && <p className="px-1.5 text-[13px] text-destructive">{post.error.message}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-w-0 items-center gap-1 rounded-control ps-2 text-[13px] text-muted-foreground hover:bg-accent focus-within:bg-accent">
                <span aria-hidden>#</span>
                <NativeSelect unstyled value={channel} onChange={(event) => setPicked(event.target.value)} aria-label="Channel" className="h-6.5 max-w-56 text-foreground">
                  {postable.length === 0 && <NativeSelectOption value="">No channel yet</NativeSelectOption>}
                  {postable.map((each) => (
                    <NativeSelectOption key={each} value={each}>
                      {each}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <span className="ml-auto text-xs text-muted-foreground/70 pointer-coarse:hidden">↵ posts · ⇧↵ new line</span>
              <button type="submit" disabled={!canPost} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
                Post
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function ChannelPicker({ rule, known, onChange }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void }) {
  const [typed, setTyped] = useState('')
  const listed = [...new Set([...rule.channels, ...known])]
  const toggle = (channel: string) => onChange({ ...rule, channels: rule.channels.includes(channel) ? rule.channels.filter((each) => each !== channel) : [...rule.channels, channel] })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<button type="button" className="flex max-w-56 items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-[12px] hover:bg-accent" />}>
        <span className="truncate">{rule.channels.length === 0 ? 'Every channel' : rule.channels.join(', ')}</span>
        <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-60">
        <DropdownMenuCheckboxItem closeOnClick={false} checked={rule.channels.length === 0} onCheckedChange={() => onChange({ ...rule, channels: [] })}>
          Every channel
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {listed.map((channel) => (
          <DropdownMenuCheckboxItem key={channel} closeOnClick={false} checked={rule.channels.includes(channel)} onCheckedChange={() => toggle(channel)}>
            {channel}
          </DropdownMenuCheckboxItem>
        ))}
        <form
          className="p-1"
          onSubmit={(event) => {
            event.preventDefault()
            if (typed.trim() !== '' && !rule.channels.includes(typed.trim())) onChange({ ...rule, channels: [...rule.channels, typed.trim()] })
            setTyped('')
          }}
        >
          <Input nativeInput size="sm" aria-label="Another channel" value={typed} onChange={(event) => setTyped(event.target.value)} onKeyDown={(event) => event.key !== 'Escape' && event.stopPropagation()} placeholder="Another channel" className="sm:text-[12px]" />
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RuleRow({ rule, known, onChange, onRemove }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void; readonly onRemove?: (() => void) | undefined }) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ChannelPicker rule={rule} known={known} onChange={onChange} />
      {rule.labels.map((word) => (
        <span key={word} className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
          {word}
          <button type="button" aria-label={`Remove ${word}`} onClick={() => onChange({ ...rule, labels: rule.labels.filter((each) => each !== word) })} className="text-muted-foreground/70 hover:text-destructive">
            <X className="size-3" />
          </button>
        </span>
      ))}
      {typed === null ? (
        <button type="button" onClick={() => setTyped('')} className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-1.5 py-0.5 text-[11px] text-muted-foreground/70 hover:text-foreground">
          <Plus className="size-3" /> Label
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const word = typed.trim()
            if (word !== '' && !rule.labels.includes(word)) onChange({ ...rule, labels: [...rule.labels, word] })
            setTyped(null)
          }}
        >
          <Input nativeInput size="sm" font="mono" aria-label="Filter" autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} onBlur={(event) => event.currentTarget.form?.requestSubmit()} placeholder="stage=review|build" className="w-44 sm:text-[11px]" />
        </form>
      )}
      {onRemove !== undefined && (
        <button type="button" aria-label="Remove this rule" onClick={onRemove} className="ml-auto rounded-md p-0.5 text-muted-foreground/70 hover:text-destructive">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

const blankRules: readonly Rule[] = [{ channels: [], labels: [] }]

const page = 40

const firstScreen = 12

function useChannelMenu({ channel, isDynamic, rules, onGone, onSaved }: { readonly channel: string | undefined; readonly isDynamic: boolean; readonly rules: readonly Rule[]; readonly onGone: () => void; readonly onSaved: (path: string) => void }) {
  const actions = useChannelActions()
  const [asking, setAsking] = useState<'save' | 'rename' | 'delete' | null>(null)
  const markRead = useMarkChannelRead(channel)
  const notifications = useLevelItems(isDynamic ? undefined : channel)
  const items: Action[] =
    channel === undefined
      ? []
      : [
          { label: 'Mark as read', icon: <CheckCheck />, isDisabled: markRead.count === 0, onSelect: markRead.mark },
          ...(isDynamic ? [] : [notifications.item]),
          { label: 'Rename channel', icon: <Pencil />, onSelect: () => setAsking('rename') },
          ...(isDynamic ? [] : [{ label: 'Archive channel', icon: <Archive />, onSelect: () => actions.archive.mutate(channel, { onSuccess: onGone }) }]),
          null,
          { label: 'Delete channel', icon: <Trash2 />, isDestructive: true, onSelect: () => setAsking('delete') },
        ]
  const dialogs = (
    <>
      {asking === 'save' && (
        <ChannelNameDialog title="Save as a dynamic channel" description="It lists every thread this filter matches, live, on every machine." initial="" action="Save" onDone={(path) => (setAsking(null), path !== null && actions.create.mutate({ path, rules }, { onSuccess: () => onSaved(path) }))} />
      )}
      {asking === 'rename' && channel !== undefined && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={channel} action="Rename" onDone={(to) => (setAsking(null), to !== null && to !== channel && actions.rename.mutate({ path: channel, to }, { onSuccess: () => onSaved(to) }))} />}
      {asking === 'delete' && channel !== undefined && (
        <ConfirmDialog title={`Delete #${channel}?`} description={isDynamic ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setAsking(null), isConfirmed && actions.remove.mutate(channel, { onSuccess: onGone }))} />
      )}
    </>
  )
  const update = () => {
    if (channel === undefined) return
    actions.remove.mutate(channel, { onSuccess: () => actions.create.mutate({ path: channel, rules }, { onSuccess: () => onSaved(channel) }) })
  }
  return { items, dialogs, error: actions.error, update, save: () => setAsking('save'), markRead: markRead.mark }
}

function ChannelMenu({ menu, isDynamic, isChanged, isSaved }: { readonly menu: ReturnType<typeof useChannelMenu>; readonly isDynamic: boolean; readonly isChanged: boolean; readonly isSaved: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {menu.error !== null && <span className="max-w-48 truncate text-xs text-destructive">{menu.error.message}</span>}
      {isChanged && isDynamic && (
        <Button size="sm" onClick={menu.update}>
          Update<span className="max-sm:hidden"> channel</span>
        </Button>
      )}
      {(isChanged || !isSaved) && (
        <Button size="sm" variant={isDynamic ? 'outline' : 'default'} onClick={menu.save}>
          <Bookmark />
          <span className="max-sm:sr-only">Save as channel</span>
        </Button>
      )}
      {menu.items.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Channel actions" />}>
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <MenuActions items={menu.items} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {menu.dialogs}
    </div>
  )
}

export function BoardScreen() {
  const search = boardRoute.useSearch()
  return isBoardHome(search) ? <BoardHome /> : <BoardStream />
}

const threadWidthKey = 'cmod-web-ui:thread-width'

function FollowButton({ thread }: { readonly thread: string }) {
  const activity = useQuery(queries.activity())
  const isFollowing = activity.data?.some((item) => item.thread === thread && isFollowed(item)) === true
  const follow = useMutation({ mutationFn: () => inboxAct(thread, isFollowing ? 'unfollow' : 'follow') })
  const label = isFollowing ? 'Following: every reply reaches your Activity' : 'Follow: get every reply in your Activity'
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label={isFollowing ? 'Following' : 'Follow'} aria-pressed={isFollowing} disabled={follow.isPending} onClick={() => follow.mutate()} />}>{isFollowing ? <BellRing className="text-primary" /> : <Bell />}</TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
}

function ThreadMenu({ message, thread, taskItems }: { readonly message: BoardMessage; readonly thread: string; readonly taskItems: readonly Action[] }) {
  const { mark, settle, reminders, copyLink } = useMessageActions(message, thread)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Thread actions" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <MenuActions
          items={[
            { label: 'Copy link', icon: <Link2 />, onSelect: copyLink },
            { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
            { label: 'Snooze', icon: <AlarmClock />, items: reminders },
            { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
            { label: 'Done', icon: <CircleCheck />, onSelect: () => settle.mutate('done') },
            ...(taskItems.length > 0 ? [null, ...taskItems] : []),
          ]}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThreadBar({ id, message, taskItems = [], onClose, buttons }: { readonly buttons?: ReactNode; readonly id: string; readonly message?: BoardMessage; readonly taskItems?: readonly Action[]; readonly onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border px-3 pt-[calc(env(safe-area-inset-top)+0.375rem)] pb-1.5 lg:pr-3 lg:pl-5">
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Back to the threads" className="-ml-1 lg:hidden">
        <ArrowLeft />
      </Button>
      <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center leading-tight">
        <span className="text-[15px] font-bold">Thread</span>
        {message !== undefined && (
          <Link to="/board" search={{ channel: message.channel, thread: id }} className="w-fit max-w-full truncate text-xs text-muted-foreground no-underline hover:text-foreground hover:underline">
            #{message.channel}
          </Link>
        )}
      </div>
      {buttons}
      {message !== undefined && (
        <>
          <FollowButton thread={id} />
          <ThreadMenu message={message} thread={id} taskItems={taskItems} />
        </>
      )}
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Close the thread" title="Close (Esc)" className="max-lg:hidden">
        <X />
      </Button>
    </div>
  )
}

export function OpenThread({ id, onClose, inbox }: { readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity }) {
  return (
    <ThreadPanel>
      <ThreadPane key={id} id={id} onClose={onClose} inbox={inbox} />
    </ThreadPanel>
  )
}

/** The Board's thread panel on the right. Its left edge drags to resize it, as the sidebar's right edge does, and the width is kept. */
function ThreadPanel({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const [saved, setSaved] = useState(() => getLocalStorageItem(threadWidthKey, z.number()))
  const [boardWidth, setBoardWidth] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth))
  useLayoutEffect(() => {
    const board = panel.current?.parentElement
    if (!board) return
    setBoardWidth(board.getBoundingClientRect().width)
    const page = document.documentElement.style
    const watcher = new ResizeObserver(() => {
      setBoardWidth(board.getBoundingClientRect().width)
      page.setProperty('--open-thread', `${panel.current?.offsetWidth ?? 0}px`)
    })
    watcher.observe(board)
    if (panel.current !== null) watcher.observe(panel.current)
    return () => {
      watcher.disconnect()
      page.removeProperty('--open-thread')
    }
  }, [])
  const resize = useResizeDrag<HTMLDivElement>((event) => {
    const node = panel.current
    const board = node?.parentElement
    if (!node || !board || event.pointerType === 'touch') return null
    const bounds = threadWidthBounds(board.getBoundingClientRect().width)
    // React wrote this value; a drag that ends without a move puts it back, since React sees no change to write.
    const before = node.style.getPropertyValue('--thread-width')
    return {
      width: node.getBoundingClientRect().width,
      edge: 'left',
      bounds,
      resize(width) {
        node.style.setProperty('--thread-width', `${width}px`)
        return width
      },
      finish(width, moved) {
        if (!moved) {
          node.style.setProperty('--thread-width', before)
          return
        }
        setSaved(width)
        try {
          setLocalStorageItem(threadWidthKey, width, z.number())
        } catch {}
      },
      cleanup(committed) {
        if (!committed) node.style.setProperty('--thread-width', before)
      },
    }
  })
  const width = threadWidth(saved, boardWidth)
  return (
    <div ref={panel} style={{ ['--thread-width' as string]: `${width}px` }} className="relative flex min-h-0 w-full min-w-0 flex-col border-border lg:w-(--thread-width) lg:shrink-0 lg:border-l">
      <div
        ref={resize.ref}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the thread panel"
        title="Drag to resize the thread panel"
        onPointerDown={resize.onPointerDown}
        onPointerMove={resize.onPointerMove}
        onPointerUp={resize.onPointerUp}
        onPointerCancel={resize.onPointerCancel}
        onLostPointerCapture={resize.onLostPointerCapture}
        onDoubleClick={() => {
          setSaved(null)
          try {
            localStorage.removeItem(threadWidthKey)
          } catch {}
        }}
        className="absolute inset-y-0 -left-1 z-20 hidden w-2 cursor-col-resize touch-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors hover:after:bg-primary/50 lg:block"
      />
      {children}
    </div>
  )
}

function BoardStream() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const channels = useQuery(queries.channels())
  const sessions = useMentionables()
  const current = search.channel === undefined ? undefined : channels.data?.find((each) => each.channel === search.channel)
  const isDynamic = current?.rules !== undefined
  const base: readonly Rule[] = search.channel === undefined ? blankRules : (current?.rules ?? [{ channels: [search.channel], labels: [] }])
  const rules = search.rules ?? (search.channel === undefined ? blankRules : [{ channels: [search.channel], labels: [] }])
  const isChanged = search.rules !== undefined && !sameRules(search.rules, base)
  const listing = useFilterThreads(rules, { showFinished: search.finished === true, hideReminded: isDynamic })
  const marks = useReadMarks()
  const [isEditing, setEditing] = useState(false)
  const typed = search.q ?? ''
  const setTyped = (q: string) => void navigate({ search: (before) => ({ ...before, q: q === '' ? undefined : q }), replace: true })
  const words = typed.trim().toLowerCase()
  const shown = words === '' ? listing.threads : listing.threads.filter(({ message }) => `${message.channel}\n${message.author.name}\n${message.text}`.toLowerCase().includes(words))
  const stream = shown.toSorted((a, b) => a.message.createdAt.localeCompare(b.message.createdAt))
  const [shownWindow, setWindow] = useState({ place: '', size: page })
  const openAt = search.thread === undefined ? -1 : stream.findIndex((each) => each.message.id === search.thread)
  const place = JSON.stringify([search.channel, search.rules, typed])
  const isSettled = shownWindow.place === place
  const size = Math.max(isSettled ? shownWindow.size : firstScreen, openAt === -1 ? 0 : stream.length - openAt)
  const visible = stream.slice(-size)
  const older = stream.length - visible.length
  const days = visible.reduce<{ day: string; threads: Listed[] }[]>((groups, each) => {
    const day = dayOf(each.message.createdAt)
    const group = groups.at(-1)
    if (group?.day === day) group.threads.push(each)
    else groups.push({ day, threads: [each] })
    return groups
  }, [])
  const streamRef = useRef<HTMLDivElement>(null)
  const isFolded = !isEditing && !isChanged && search.channel !== undefined
  const editing = search.rules ?? base
  const ruleText = editing.map((rule) => [rule.channels.length === 0 ? 'every channel' : rule.channels.join(', '), ...rule.labels].join(' · ')).join('  or  ')
  const known = (channels.data ?? []).map((each) => each.channel)
  const setRules = (next: readonly Rule[]) => void navigate({ search: (before) => ({ ...before, rules: sameRules(base, next) ? undefined : [...next] }) })
  const open = useCallback((thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) }), [navigate])
  const channelMenu = useChannelMenu({ channel: search.channel, isDynamic, rules: editing, onGone: () => void navigate({ search: {} }), onSaved: (path) => (setEditing(false), void navigate({ search: { channel: path } })) })

  useEffect(() => setEditing(false), [search.channel])
  useEffect(() => {
    if (isSettled) return
    let timer = 0
    const frame = requestAnimationFrame(() => (timer = window.setTimeout(() => setWindow({ place, size: page }))))
    return () => (cancelAnimationFrame(frame), window.clearTimeout(timer))
  }, [place, isSettled])
  useEffect(() => {
    if (search.thread === undefined) return
    const frame = requestAnimationFrame(() => document.querySelector(`[data-thread="${CSS.escape(search.thread ?? '')}"]`)?.scrollIntoView({ block: 'nearest' }))
    return () => cancelAnimationFrame(frame)
  }, [search.thread])
  useKeptScroll(streamRef, place, {
    isReady: !listing.isPending,
    isSaving: !listing.isPlaceholder,
    isLasting: true,
    start: (element) => {
      const selected = search.thread === undefined ? null : element.querySelector(`[data-thread="${CSS.escape(search.thread)}"]`)
      if (selected === null) element.scrollTop = element.scrollHeight
      else selected.scrollIntoView({ block: 'center' })
    },
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable=true], [role=dialog], [role=menu]') !== null || event.metaKey || event.ctrlKey || event.altKey) return
      const index = stream.findIndex((each) => each.message.id === search.thread)
      const step = event.key === 'j' || event.key === 'ArrowDown' ? 1 : event.key === 'k' || event.key === 'ArrowUp' ? -1 : 0
      if (event.key === 'Escape' && !event.shiftKey && search.thread !== undefined) {
        event.preventDefault()
        open(undefined)
        return
      }
      if (event.key === 'Escape' && !event.shiftKey && search.channel !== undefined) {
        event.preventDefault()
        channelMenu.markRead()
        return
      }
      if (step === 0) return
      const found = stream[index === -1 ? (step === 1 ? 0 : stream.length - 1) : Math.min(Math.max(index + step, 0), stream.length - 1)]
      if (found === undefined) return
      event.preventDefault()
      open(found.message.id)
      document.querySelector(`[data-thread="${CSS.escape(found.message.id)}"]`)?.scrollIntoView({ block: 'nearest' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const onlyChannel = !isDynamic && rules.length === 1 && rules[0]?.channels.length === 1 ? rules[0].channels[0] : undefined
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header
        className={search.thread !== undefined ? 'max-lg:hidden' : undefined}
        actions={
          <div className="flex items-center gap-1.5">
            <label className="flex w-36 items-center rounded-md border border-border bg-card ps-2 focus-within:w-56 focus-within:border-primary/60 max-sm:w-24 max-sm:focus-within:w-40 motion-safe:transition-[width]">
              <Search className="size-3.5 shrink-0 text-muted-foreground/70" />
              <Input nativeInput unstyled size="sm" type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search" aria-label="Search these threads" className="min-w-0 flex-1 text-[13px]" />
              {typed !== '' && (
                <button type="button" aria-label="Clear the search" onClick={() => setTyped('')} className="text-muted-foreground/70 hover:text-foreground">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            <button type="button" onClick={() => setEditing(isFolded)} title={ruleText} aria-pressed={!isFolded} className={cn('flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] hover:bg-accent hover:text-foreground', isFolded ? 'text-muted-foreground' : 'bg-accent text-foreground')}>
              <ListFilter className="size-3.5" />
              <span className="max-sm:hidden">Filter</span>
            </button>
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost-muted" size="sm" aria-pressed={search.finished === true} className={cn(search.finished === true && 'bg-accent text-foreground')} onClick={() => void navigate({ search: (before) => ({ ...before, finished: before.finished === true ? undefined : true }), replace: true })} />}>
                <CheckCheck />
                <span className="max-sm:hidden">Finished</span>
              </TooltipTrigger>
              <TooltipPopup>{search.finished === true ? 'Hide finished work' : 'Show finished work'}</TooltipPopup>
            </Tooltip>
            <ChannelMenu menu={channelMenu} isDynamic={isDynamic} isChanged={isChanged} isSaved={search.channel !== undefined} />
          </div>
        }
      >
        <ContextMenu items={channelMenu.items}>
        <h1 className="flex min-w-0 items-center gap-1.5 truncate font-semibold">
          {isDynamic && <ListFilter className="size-4 shrink-0 text-muted-foreground" />}
          <span className="truncate">{search.channel === undefined ? 'New dynamic channel' : isDynamic ? search.channel : `#${search.channel}`}</span>
        </h1>
        </ContextMenu>
        {shown.length > 0 && <span className="text-xs text-muted-foreground/70 tabular-nums">{shown.length}</span>}
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          {!isFolded && (
            <div className="flex shrink-0 flex-col gap-1.5 border-b border-border px-3 py-2">
              {editing.map((rule, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  {index > 0 && <span className="text-[11px] font-medium text-muted-foreground/70 uppercase">or</span>}
                  <RuleRow rule={rule} known={known} onChange={(changed) => setRules(editing.map((each, at) => (at === index ? changed : each)))} onRemove={editing.length > 1 ? () => setRules(editing.filter((_, at) => at !== index)) : undefined} />
                </div>
              ))}
              <button type="button" onClick={() => setRules([...editing, { channels: [], labels: [] }])} className="w-fit text-[11px] text-muted-foreground/70 hover:text-foreground">
                + Or
              </button>
            </div>
          )}
          <div ref={streamRef} className="min-h-0 flex-1 overflow-y-auto pt-5 pb-2">
            {listing.isPending && listing.threads.length === 0 && <Loading shape="posts" rows={5} />}
            {listing.error !== null && <p className="px-4 py-3 text-destructive">{listing.error.message}</p>}
            {older > 0 && isSettled && (
              <button
                type="button"
                onClick={(event) => {
                  const element = streamRef.current
                  const fromBottom = element === null ? 0 : element.scrollHeight - element.scrollTop
                  setWindow({ place, size: size + page })
                  requestAnimationFrame(() => element !== null && (element.scrollTop = element.scrollHeight - fromBottom))
                  event.currentTarget.blur()
                }}
                className="mx-auto mb-2 block rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                Show {Math.min(page, older)} older of {older}
              </button>
            )}
            {days.map(({ day, threads }) => (
              <section key={day} className="relative">
                <div className="flex items-center gap-3 px-5 py-1.5 max-md:hidden" aria-hidden>
                  <span className="h-px flex-1 bg-border" />
                  <span className="h-px flex-1 bg-border" />
                </div>
                <span className="pointer-events-none sticky top-2 z-10 -mt-[30px] mb-1.5 flex justify-center max-md:-top-5 max-md:my-0 max-md:border-b max-md:border-border max-md:bg-background max-md:py-1.5">
                  <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-sm">{day}</span>
                </span>
                {threads.map((each) => (
                  <StreamMessage
                    key={each.message.id}
                    showChannel={onlyChannel === undefined}
                    each={each}
                    isSelected={each.message.id === search.thread}
                    isUnread={(marks.get(each.message.id)?.unread ?? 0) > 0}
                    openThread={open}
                  />
                ))}
              </section>
            ))}
            {!listing.isPending && !listing.isPlaceholder && listing.error === null && shown.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">No thread matches this filter.</p>}
          </div>
          {search.channel !== undefined && !isDynamic && search.rules === undefined && !search.channel.includes(':') && <ChannelComposer channel={search.channel} onPosted={(id) => open(id)} />}
        </div>
        {search.thread !== undefined && <OpenThread id={search.thread} onClose={() => open(undefined)} />}
      </div>
    </div>
  )
}
