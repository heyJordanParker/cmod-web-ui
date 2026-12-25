import { Part, PlainComposer, PlainText, SendButton } from '../components/part.js'
import { PlainThread } from '../components/plain-screen.js'
import { plainPost } from '../../shared/plain.js'
import { RoleBadges } from '../components/role-badges.js'
import { useAuthor, Avatar, Initial, useMessageActions, useLongPress, pressable, MessageActions, Attachments, Reactions, messageItems } from '../components/post.js'
import { heldPlace, keepOpened, keptOpened, useHeldPost, useLeaving } from '../lib/held-post.js'
import { linesOf, newIn, type Line } from '../../shared/tree.js'
import { readPosts } from '../lib/thread-acts.js'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { AlarmClock, ArrowLeft, Bookmark, Check, Circle, CircleCheck, CircleDashed, CircleDot, CircleSlash, Ellipsis, Hand, Link2, Loader2, Plus, Reply, X } from 'lucide-react'
import { Fragment, memo, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { drawnNext, firstDrawn, isWhole, type Drawn } from '../../shared/drawn.js'
import { ownerOf, type BoardMessage, type BoardThread, type Task, type ThreadLevel } from '../../shared/board.js'
import { blockersText, isBlocked, isWaitingOnYou } from '../../shared/blockers.js'
import { LinkOrigin } from '../components/file-preview.js'
import { EditedMenu } from '../components/post-versions.js'
import { SkillNames, useSkillsOf } from '../components/skill.js'
import { audienceOf, type Audience } from '../../shared/skills.js'
import { Markdown } from '../components/markdown.js'
import { PostFiles } from '../lib/files.js'
import { AttachedFiles, useAttachments } from '../components/attach.js'
import { isDone, LabelChip, LabelPills, placeOf, stateNames, useBoardPress } from '../components/label.js'
import { CloseButton } from '../components/close-thread.js'
import { useQuickAnswers } from '../components/answers.js'
import { FillProvider, PressProvider } from '../components/press.js'
import { Reference, useDirectory, useOpenReference } from '../components/mention.js'
import { QuoteBar } from '../components/quote-bar.js'
import { useSelecting } from '../lib/selected.js'
import { bothHandlers, useSwipe } from '../lib/useSwipe.js'
import { withQuote, withWords } from '../../shared/quotes.js'
import { MessageBox } from '../components/message-box.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from '../components/ui/tooltip.js'
import { encodeMentions, nameOf, refsIn } from '../../shared/mentions.js'
import { isUnanswered } from '../../shared/activity.js'
import { answersOf, withoutAnswers, type Answer } from '../../shared/answers.js'
import { labelDefinitions } from '../../shared/labels.js'
import { agentIn, channelLabel } from '../../shared/direct.js'
import { thinkingIn } from '../../shared/statuses.js'
import { Button } from '../components/ui/button.js'
import { Input } from '../components/ui/input.js'
import { Textarea } from '../components/ui/textarea.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { api, read } from '../lib/api.js'
import { draftText, useDrafts, useEdit } from '../lib/drafts.js'
import { useArrived } from '../lib/arrived.js'
import type { Move } from '../lib/screen-motion.js'
import { isGuest, useIsGuest } from '../lib/account.js'
import { sendReply, type Body } from '../lib/send.js'
import { canTakeCursor, replyIn } from '../lib/thread-box.js'
import { cn } from '../lib/utils.js'
import { isCurrent } from '../lib/lists.js'
import { useTyping } from '../lib/typing.js'
import { AgentTile } from '../components/agent-look.js'
import { useNames } from '../lib/names.js'
import { threadLevelsItem, ThreadNotifications, useThreadLevels } from '../components/notification-settings.js'
import { useShown } from '../lib/pending.js'
import { listedOf, queries, queryClient } from '../lib/query.js'
import { assignTo, changeLabels, editPost, inboxAct, unblockTask, type LabelChange } from '../lib/thread-acts.js'
import { Age, TimeLabel } from '../components/time.js'
import { plainOf, wholeOf, withoutFrontMatter } from '../lib/text.js'
import { threadWidth, threadWidthBounds } from '../../shared/thread-width.js'
import { useResizeDrag } from '../hooks/useResizeDrag.js'
import { getLocalStorageItem, setLocalStorageItem } from '../hooks/useLocalStorage.js'
import { z } from 'zod'
import { PriorityMenu } from '../components/priority.js'
import { Loading } from '../components/loading.js'

function StateIcon({ task }: { readonly task: Task | undefined }) {
  if (task === undefined) return <Circle className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Post" />
  if (isWaitingOnYou(task)) return <Hand className="size-3.5 shrink-0 text-needs" aria-label="Waiting on you" />
  const icon: Readonly<Record<string, ReactNode>> = {
    ready: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground" aria-label="Ready" />,
    waiting: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Waiting" />,
    claimed: <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" />,
    blocked: <CircleSlash className="size-3.5 shrink-0 text-destructive" aria-label="Blocked" />,
    completed: <CircleCheck className="size-3.5 shrink-0 text-merged" aria-label="Closed" />,
    canceled: <CircleSlash className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Not planned" />,
    failed: <X className="size-3.5 shrink-0 text-destructive" aria-label="Failed" />,
  }
  return icon[task.state] ?? <Circle className="size-3.5 shrink-0 text-muted-foreground/70" />
}

function TaskState({ task }: { readonly task: Task }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold', isWaitingOnYou(task) ? 'bg-needs/15 text-needs' : 'bg-foreground/8 text-foreground')}>
      <StateIcon task={task} />
      {isWaitingOnYou(task) ? 'Waiting on you' : (stateNames[task.state] ?? task.state)}
    </span>
  )
}

const typingEvery = 3000

export const NewLine = ({ className = 'pl-4 md:pl-5' }: { readonly className?: string | undefined }) => (
  <div role="separator" aria-label="New" className={cn('flex items-center gap-2 pr-5 py-1 text-xs font-bold text-destructive', className)}>
    <span className="h-px flex-1 bg-destructive/60" />
    New
  </div>
)

export function WorkingRow({ agent, name, does }: { readonly agent?: string; readonly name: string; readonly does: string }) {
  return (
    <div role="status" className="thinking-row flex items-center gap-2 px-4 py-2 md:px-5">
      <span className="w-9 shrink-0">
        {agent === undefined ? <Initial name={name} isPerson size="large" /> : <AgentTile id={agent} size="large" />}
      </span>
      <span className="min-w-0 truncate text-[15px] font-bold text-foreground">{name}</span>
      <span className="shrink-0 text-[15px] text-muted-foreground">is {does}…</span>
    </div>
  )
}

export const ThinkingRow = ({ agent }: { readonly agent: string }) => <WorkingRow agent={agent} name={nameOf(agent, useNames())} does="thinking" />

const TypingRows = ({ thread }: { readonly thread: string }) => useTyping(thread).map(({ actor, name }) => <WorkingRow key={actor} name={name} does="typing" />)

const noActions: readonly Action[] = []

/** How far in a post stands: a main reply at the edge, and each level under it at the text of the post it answers. */
const indents = ['pl-4 md:pl-5', 'pl-[3.75rem] md:pl-16', 'pl-[5.75rem] md:pl-24', 'pl-[7.75rem] md:pl-32', 'pl-[9.75rem] md:pl-40'] as const

const MessageView = memo(function MessageView(props: Parameters<typeof PostView>[0]) {
  const { message, depth = 0 } = props
  return (
    <Part name="a post" of={message} plain={() => <div data-message-id={message.id} className={cn('py-2 pr-4 md:pr-5', indents[depth])}><PlainText text={plainPost(message).text} /></div>}>
      <PostView {...props} />
    </Part>
  )
})

function PostView({ message, thread, audience, isHighlighted = false, isArriving = false, isAsking = false, level, taskItems = noActions, about, depth = 0, to, onReply, onQuote, onFill }: { readonly onFill: (post: string, words: string) => void; readonly onQuote: (post: string, text: string) => void; /** The list on the message box holds this post's answers. */ readonly isAsking?: boolean; readonly level?: ThreadLevel; readonly depth?: number; readonly to?: BoardMessage | undefined; readonly onReply?: ((id: string) => void) | undefined; readonly message: BoardMessage; readonly thread: string; readonly audience: Audience; readonly isHighlighted?: boolean; readonly isArriving?: boolean; readonly taskItems?: readonly Action[]; readonly about?: ReactNode }) {
  const { text: editing, setText: setEditing, close: closeEdit } = useEdit(`edit ${message.id}`)
  const edit = useMutation({
    mutationFn: (text: string) => editPost(message.id, text),
    onMutate: closeEdit,
    onError: (_error, text) => setEditing(text),
  })
  const author = useAuthor(message)
  const [isSheetOpen, setSheetOpen] = useState(false)
  const reply = onReply === undefined ? undefined : () => onReply(message.id)
  const press = useLongPress(() => editing === null && setSheetOpen(true))
  const row = useRef<HTMLDivElement>(null)
  const swipe = useSwipe(row, editing === null && reply !== undefined, () => reply?.(), 'reply')
  const actions = useMessageActions(message, thread)
  const isOwn = message.by.actor === 'person'
  const onEdit = () => setEditing(message.text)
  const boardPress = useBoardPress(message, thread)
  const fill = useCallback((words: string) => onFill(message.id, words), [onFill, message.id])
  const { names } = useSkillsOf(message.text, audience)
  return (
    <SkillNames value={names}>
    <PressProvider value={boardPress}>
    <FillProvider value={fill}>
    <ContextMenu items={editing === null ? [...messageItems(actions, message, isOwn, reply, onEdit, level, 'Reply'), ...(taskItems.length > 0 ? [null, ...taskItems] : [])] : []} isTouchSheet>
    <div className="relative overflow-x-clip">
    <Reply aria-hidden data-swipe-reply className="absolute top-3 left-4 size-5 text-primary opacity-0" />
    <div ref={row} {...bothHandlers(press.handlers, swipe.handlers)} data-message-id={message.id} className={cn('group relative flex touch-pan-y gap-2 pr-4 hover:bg-foreground/4 md:pr-5', depth === 0 ? 'py-2' : 'py-1.5', indents[depth], isHighlighted && 'bg-needs/8 shadow-[inset_3px_0_0] shadow-needs hover:bg-needs/12', editing === null && pressable, isArriving && 'post-in')}>
      <span className={cn('shrink-0 self-start', depth === 0 ? 'mt-1 size-9' : 'size-6')}>
        <Avatar message={message} name={author} size={depth === 0 ? 'large' : 'small'} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className={cn('flex min-w-0 flex-wrap items-baseline gap-x-2', to !== undefined && 'max-w-3/5 shrink-0')}>
            <span className="max-w-full truncate text-[15px] font-bold text-foreground">{author}</span>
            <RoleBadges id={message.author.handle} />
          </span>
          {to !== undefined && <AnswerTo post={to} />}
          <LabelPills message={message} />
          <TimeLabel at={message.createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums" />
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
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={edit.isPending}>
                Save
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={closeEdit}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div data-quotable={message.id} className="quotable text-[15px] leading-[1.46668] text-foreground">
            <LinkOrigin value={{ session: message.author.handle }}>
              <PostFiles value={message.attachments}><Markdown text={withoutFrontMatter(isAsking ? withoutAnswers(message.text) : message.text)} from={message} /></PostFiles>
            </LinkOrigin>
          </div>
        )}
        <Attachments message={message} />
        <Reactions message={message} />
      </div>
      {editing === null && <MessageActions message={message} actions={actions} level={level} isOwn={isOwn} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onReply={reply} replyName="Reply" onEdit={onEdit} />}
      <QuoteBar post={message.id} onQuote={(text) => onQuote(message.id, text)} onMore={() => setSheetOpen(true)} />
    </div>
    </div>
    </ContextMenu>
    </FillProvider>
    </PressProvider>
    </SkillNames>
  )
}

const AnswerTo = ({ post }: { readonly post: BoardMessage }) => <span className="min-w-0 truncate text-xs text-muted-foreground">to {useAuthor(post)}</span>

function LabelEditor({ message }: { readonly message: BoardMessage }) {
  const [adding, setAdding] = useState<string | null>(null)
  const label = useMutation({
    mutationFn: (change: LabelChange) => changeLabels(message.id, change),
    onMutate: () => setAdding(null),
  })
  const assign = useMutation({
    mutationFn: (to: string | null) => assignTo(message.id, to),
    onMutate: () => setAdding(null),
  })
  const owner = ownerOf(message)
  const { task, closed } = message
  const labels = Object.entries(message.labels)
    .filter(([name]) => name !== 'board.task' && name !== 'owner' && name !== 'priority' && labelDefinitions[name] === undefined)
    .concat(owner === undefined ? (message.labels['owner'] === undefined ? [] : [['owner', message.labels['owner']]]) : [['owner', owner]])
    .toSorted(([a], [b]) => placeOf(a) - placeOf(b))
  const removerOf = (name: string) => {
    if (name === 'owner' && owner !== undefined) return task?.for == null ? undefined : () => assign.mutate(null)
    return name.startsWith('board.') ? undefined : () => label.mutate({ unset: [name] })
  }
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-1.5 py-1 pointer-coarse:gap-x-5">
      {task !== undefined ? <TaskState task={task} /> : closed != null && <TaskState task={{ state: closed.as, blockedBy: [] }} />}
      {task !== undefined && !isDone(task) && (
        <span className="inline-flex items-center gap-3 text-[13px]">
          <span className="text-muted-foreground">Priority</span>
          <PriorityMenu message={message} hasName />
        </span>
      )}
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
    </div>
  )
}

function WaitingCard({ task, thread }: { readonly task: Task; readonly thread: BoardThread }) {
  const names = useNames()
  const all = useShown({ ...queries.activityList('all'), enabled: isWaitingOnYou(task) })
  const asked = refsIn(task.blocked?.reason ?? '').find((ref) => ref.kind === 'thread')?.id ?? all.data?.find((row) => row.thread === thread.message.id)?.post.id
  const here = [thread.message, ...thread.replies].find((each) => each.id === asked)
  const elsewhere = useShown({ ...queries.post(asked ?? ''), enabled: isWaitingOnYou(task) && asked !== undefined && here === undefined })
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
            {wholeOf(question.text, names, question.references)}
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

/** What Activity adds to an open thread: its row's buttons, and the way to the next row. */
export type InActivity = { readonly buttons: ReactNode; readonly onNext: () => void; /** Marks the row Done and opens the next one. */ readonly onDone: (() => void) | undefined }

const repliesText = (count: number) => `${count} ${count === 1 ? 'reply' : 'replies'}`

const foldedLine = 'flex min-h-8 max-w-full items-center gap-2 rounded-md px-1.5 py-1 -ml-1.5 text-[13px] whitespace-nowrap hover:bg-card'

/** A discussion between agents, folded to one line: who wrote in it, how many replies, how many are new, and how long ago the last came. */
function FoldedReplies({ line, unread, onOpen }: { readonly line: Extract<Line, { kind: 'folded' | 'more' }>; readonly unread: ReadonlySet<string>; readonly onOpen: () => void }) {
  const writers = [...new Map(line.posts.map((each) => [each.by.actor, each])).values()]
  const last = line.posts.reduce((latest, each) => (each.createdAt > latest.createdAt ? each : latest))
  const fresh = line.posts.filter((each) => unread.has(each.id)).length
  const isMore = line.kind === 'more'
  return (
    <div className={cn('pr-4 pb-1 md:pr-5', indents[line.depth + 1])}>
      <button type="button" aria-expanded={isMore ? undefined : false} data-folded={line.under} onClick={onOpen} className={cn(foldedLine, isMore && 'flex-wrap gap-y-0 whitespace-normal')}>
        {isMore ? (
          <span className="font-bold text-primary">Continue this thread</span>
        ) : (
          <span className="flex">
            {writers.slice(0, 3).map((each) => (
              <Writer key={each.by.actor} post={each} />
            ))}
          </span>
        )}
        <span className={isMore ? 'text-muted-foreground' : 'font-bold text-primary'}>{repliesText(line.posts.length)}</span>
        {fresh > 0 && <span className="font-semibold text-foreground">{fresh} new</span>}
        {!isMore && <span className="truncate text-muted-foreground">Last reply <Age at={last.createdAt} /></span>}
      </button>
    </div>
  )
}

const Writer = ({ post }: { readonly post: BoardMessage }) => (
  <span className="rounded-full ring-2 ring-background not-first:-ml-1.5">
    <Avatar message={post} name={useAuthor(post)} size="small" />
  </span>
)

/** How long a thread is awaited before the person can ask for it again. */
const longWait = 5_000

/** Stands where a thread's posts will be. A read that failed, or that never answers, is asked again by a press. */
function AwaitedPosts({ id, error, className }: { readonly id: string; readonly error: Error | null; readonly className?: string }) {
  const [isLong, setLong] = useState(false)
  useEffect(() => {
    if (isLong) return
    const timer = window.setTimeout(() => setLong(true), longWait)
    return () => window.clearTimeout(timer)
  }, [isLong])
  const again = async () => {
    setLong(false)
    await queryClient.cancelQueries({ queryKey: queries.thread(id).queryKey, exact: true })
    await queryClient.refetchQueries({ queryKey: queries.thread(id).queryKey, exact: true })
  }
  return (
    <div className={cn('flex flex-col', className)}>
      {error === null ? <Loading shape="posts" /> : <p className="px-6 pt-16 text-center text-destructive">{error.message}</p>}
      {(isLong || error !== null) && (
        <Button size="sm" variant="outline" onClick={() => void again()} className="mt-3 self-center">
          Try again
        </Button>
      )}
    </div>
  )
}

function ThreadPane({ id, onClose, inbox, isWriting }: { readonly isWriting: boolean; readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity | undefined }) {
  const thread = useShown(queries.thread(id))
  const level = useThreadLevels()(id)
  const navigate = useNavigate()
  const { at, under } = useSearch({ strict: false })
  const isRead = thread.data !== undefined && !(thread.isPlaceholderData && listedOf(id)?.replies !== 0)
  const [opened, setOpened] = useState<string | null>()
  if (opened === undefined && isRead) setOpened(newIn(thread.data)[0] ?? null)
  const unblock = useMutation({ mutationFn: () => unblockTask(id) })
  const [openedReplies, setOpenedReplies] = useState(() => keptOpened(id))
  const [answering, setAnswering] = useState<string>()
  const scroller = useRef<HTMLDivElement>(null)
  const lines = useMemo(() => (isRead ? linesOf(thread.data, { opened: openedReplies, linked: at, top: under, answering }) : []), [isRead, thread.data, openedReplies, at, under, answering])
  const top = lines[0]
  const isArriving = useArrived(id, isRead ? thread.data.replies : undefined)
  const isContinued = under !== undefined && top?.kind === 'post' && top.post.id === under
  const target = isContinued ? under : (at ?? opened)
  const place = `${id} ${at ?? ''} ${under ?? ''}`
  const isReady = isRead && (at !== undefined || isContinued || opened !== undefined)
  const { toEnd, stay } = useHeldPost(scroller, place, { isReady, opensAt: target == null ? null : { post: target, isOnTop: isContinued } })
  const [grown, setGrown] = useState<{ readonly place: string; readonly drawn: Drawn | 'whole' }>()
  const drawn = useMemo((): Drawn => {
    if (grown?.place === place) return grown.drawn === 'whole' ? { from: 0, to: lines.length } : grown.drawn
    const kept = heldPlace(place)
    const first = kept === undefined ? target : kept === 'end' ? undefined : kept.post
    const index = lines.findIndex((line) => line.kind === 'post' && line.post.id === first)
    return firstDrawn(lines.length, index !== -1 ? index : first === id ? 0 : undefined)
  }, [grown, place, lines, target])
  useEffect(() => {
    if (!isReady || (grown?.place === place && grown.drawn === 'whole')) return
    const frame = requestAnimationFrame(() => startTransition(() => setGrown({ place, drawn: isWhole(drawn, lines.length) ? 'whole' : drawnNext(drawn, lines.length) })))
    return () => cancelAnimationFrame(frame)
  }, [drawn, isReady, lines.length, place, grown])
  useLeaving(id)
  const unread = useMemo(() => new Set(thread.data?.unread ?? []), [thread.data?.unread])
  const isReadOnly = useIsGuest()
  useEffect(() => {
    if (!isReady) return
    const posts = [...(isContinued ? [] : [id]), ...lines.flatMap((line) => (line.kind === 'post' ? [line.post.id] : []))].filter((each) => unread.has(each))
    if (posts.length > 0) void readPosts(id, posts)
  }, [isReady, lines, unread, isReadOnly])
  const fold = (post: string, isOpen: boolean) => {
    stay()
    const next = new Set(openedReplies)
    if (isOpen) next.add(post)
    else next.delete(post)
    keepOpened(id, next)
    setOpenedReplies(next)
  }
  const continueAt = (post: string | undefined) => void navigate({ to: '.', search: (before) => ({ ...before, under: post }) })
  const answer = useCallback((post: string | undefined) => (stay(), setAnswering(post)), [stay])
  /** Opens the box of a refused reply again, unless another reply is being written. */
  const reopen = (post: string) => (stay(), setAnswering((open) => open ?? post))
  /** A reply to the first post is written in the box at the end. */
  const writeAtEnd = useCallback(() => (flushSync(() => answer(undefined)), replyIn(id)), [answer, id])
  useSelecting(scroller, isReady)
  /** Writes in the box being written in, or in a new one under the post. The box at the end answers the thread's first post. */
  const writeUnder = useCallback(
    (post: string, change: (draft: string) => string) => {
      const { drafts, write } = useDrafts.getState()
      const open = answering ?? (post === id || (drafts[`thread:${id}`]?.text ?? '').trim() !== '' ? undefined : post)
      const key = open === undefined ? `thread:${id}` : `reply:${open}`
      const box = () => document.querySelector<HTMLElement>(`[data-draft="${CSS.escape(key)}"] [contenteditable]`)
      const next = change(drafts[key]?.text ?? '')
      stay()
      flushSync(() => {
        write(key, next)
        if (open !== answering) answer(open)
      })
      box()?.focus({ preventScroll: true })
      requestAnimationFrame(() => {
        const last = box()?.lastElementChild
        if (last == null) return
        window.getSelection()?.collapse(last, last.childNodes.length)
        last.scrollIntoView({ block: 'nearest' })
      })
    },
    [answering, id, answer, stay],
  )
  const quote = useCallback((post: string, text: string) => writeUnder(post, (draft) => withQuote(draft, text)), [writeUnder])
  const fill = useCallback((post: string, words: string) => writeUnder(post, (draft) => withWords(draft, words)), [writeUnder])
  const first = thread.data?.message
  const needing = useShown(queries.activity()).data?.find((row) => row.thread === id && isUnanswered(row))
  const asked = needing?.post.id
  const asking = useMemo(() => (thread.data === undefined || asked === undefined ? undefined : [thread.data.message, ...thread.data.replies].find((each) => each.id === asked)), [thread.data, asked])
  const answeredPost = useRef<string>(undefined)
  useLayoutEffect(() => {
    const sent = answeredPost.current === undefined ? undefined : thread.data?.replies.findLast((each) => each.by.actor === 'person' && each.replyTo === answeredPost.current)
    if (sent === undefined) return
    answeredPost.current = undefined
    scroller.current?.querySelector(`[data-message-id="${CSS.escape(sent.id)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [lines])
  const audience = useMemo(() => (first === undefined ? {} : audienceOf(first)), [first])
  if (thread.data === undefined)
    return (
      <>
        <ThreadBar id={id} onClose={onClose} inbox={inbox} />
        <AwaitedPosts id={id} error={thread.error} />
      </>
    )
  const { message, replies } = thread.data
  const task = message.task
  const taskItems: Action[] =
    task === undefined || isDone(task)
      ? []
      : isBlocked(task) ? [{ label: 'Unblock', icon: <Circle />, onSelect: () => unblock.mutate() }] : []
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThreadBar id={id} message={message} taskItems={taskItems} onClose={onClose} inbox={inbox} />
      <div
        ref={scroller}
        className="relative min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]"
      >
        <div className={cn('mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 md:px-8', !isReady && 'invisible')}>
          <div className="-mx-4 md:-mx-8">
            {isContinued ? (
              <div className="px-4 pb-1 md:px-5">
                <button type="button" onClick={() => continueAt(undefined)} className={cn(foldedLine, 'font-bold text-primary')}>
                  <ArrowLeft className="size-4 text-muted-foreground" />
                  Back to the whole thread
                </button>
              </div>
            ) : (
            <MessageView message={message} thread={id} audience={audience} isHighlighted={message.id === at} isAsking={message.id === asking?.id} level={level} taskItems={taskItems} onReply={writeAtEnd} onQuote={quote} onFill={fill} about={
              <>
                <LabelEditor message={message} />
                {task !== undefined && isBlocked(task) && <div className="pb-1"><WaitingCard task={task} thread={thread.data} /></div>}
                {(task?.result != null || task?.reason != null) && (
                  <div className="mb-1 rounded-lg border border-border bg-card px-3 py-2 text-[14px]">
                    <div className="mb-0.5 text-xs font-semibold text-muted-foreground">{task.state === 'completed' ? 'Report' : 'Reason'}</div>
                    <Markdown text={task.result ?? task.reason ?? ''} />
                  </div>
                )}
              </>
            } />
            )}
            {replies.length > 0 && !isContinued && (
              <div className="flex items-center gap-3 px-5 py-2 text-[13px] text-muted-foreground">
                <span>
                  {repliesText(replies.length)}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            )}
            {lines.slice(drawn.from, drawn.to).map((line) => {
              switch (line.kind) {
                case 'post':
                  return (
                    <Fragment key={line.post.id}>
                      {line.post.id === opened && (
                        <NewLine className={indents[line.depth]} />
                      )}
                      <MessageView message={line.post} thread={id} audience={audience} isHighlighted={line.post.id === at} isAsking={line.post.id === asking?.id} isArriving={isArriving(line.post)} depth={line.depth} to={line.to} onReply={answer} onQuote={quote} onFill={fill} />
                    </Fragment>
                  )
                case 'folded':
                case 'more':
                  return <FoldedReplies key={`folded ${line.under}`} line={line} unread={unread} onOpen={() => (line.kind === 'more' ? continueAt(line.under) : fold(line.under, true))} />
                case 'hide':
                  return (
                    <div key={`hide ${line.under.id}`} className={cn('pr-4 pb-1 md:pr-5', indents[line.depth + 1])}>
                      <button type="button" onClick={() => fold(line.under.id, false)} className={cn(foldedLine, 'font-medium text-muted-foreground hover:text-foreground')}>
                        Hide replies
                      </button>
                    </div>
                  )
                case 'reply':
                  return (
                    <div key={`reply ${line.under.id}`} className={cn('reply-under pt-1 pr-4 pb-2 md:pr-5', indents[line.depth + 1])}>
                      <Part name="the message box of a thread" of={id} plain={() => <PlainComposer draft={`reply:${line.under.id}`} label="Reply in the thread" action="Reply" onSend={(text) => (void sendReply({ thread: id, channel: message.channel, to: line.under.id, body: { text }, from: { box: `reply:${line.under.id}`, draft: text } }), answer(undefined))} />}><ThreadComposer id={id} channel={message.channel} task={undefined} audience={audience} to={line.under} onSend={() => answer(undefined)} onRefused={() => reopen(line.under.id)} onCancel={() => answer(undefined)} onNext={inbox?.onNext} /></Part>
                    </div>
                  )
              }
            })}
            {isCurrent(queries.thread(id).queryKey) && thinkingIn(thread.data.statuses).map((agent) => <ThinkingRow key={agent} agent={agent} />)}
            <TypingRows thread={id} />
          </div>
          <div id="thread-end" />
        </div>
        {!isReady && <AwaitedPosts id={id} error={thread.error} className="absolute inset-x-0 top-0 mx-auto max-w-3xl md:px-8" />}
      </div>
      <Part name="the message box of a thread" of={id} plain={() => <PlainComposer draft={`thread:${id}`} label="Reply in the thread" action="Reply" onSend={(text) => (void sendReply({ thread: id, channel: message.channel, to: null, answers: needing?.why === 'question' && asking !== undefined && answersOf(asking).length > 0 ? [asking.id] : undefined, body: { text }, from: { box: `thread:${id}`, draft: text } }), toEnd())} />}><ThreadComposer id={id} closes={message} channel={message.channel} task={task} audience={audience} asking={asking} isQuestion={needing?.why === 'question'} isWriting={isWriting} onSend={toEnd} onAnswer={(post) => (post === id ? toEnd() : (stay(), (answeredPost.current = post)))} onNext={inbox?.onNext} /></Part>
    </div>
  )
}

/** The message box of a thread, at its end or under the post it answers. */
function ThreadComposer({ id, closes, channel, task, audience, asking, isQuestion = false, isWriting = false, onAnswer, onSend, onRefused, onNext, to, onCancel }: { /** The thread this box can close. */ readonly closes?: BoardMessage; /** Whether the thread opens with the cursor in this box. */ readonly isWriting?: boolean; /** The post whose answers the box offers. */ readonly asking?: BoardMessage | undefined; /** Whether that post is a question the Board holds open. */ readonly isQuestion?: boolean; readonly onAnswer?: (post: string) => void; readonly to?: BoardMessage; readonly onCancel?: () => void; readonly onRefused?: () => void; readonly id: string; readonly channel: string; readonly task: BoardMessage['task']; readonly audience: Audience; readonly onSend: () => void; readonly onNext?: (() => void) | undefined }) {
  const draftKey = to === undefined ? `thread:${id}` : `reply:${to.id}`
  const isEmpty = useDrafts((state) => (state.drafts[draftKey]?.text ?? '') === '')
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (to !== undefined) form.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  const directory = useDirectory()
  const attached = useAttachments(draftKey)
  const names = useNames()
  const name = to === undefined ? '' : to.by.actor === 'person' ? 'Jordan' : plainOf(names.find((each) => each.id === to.author.name)?.title ?? to.author.name, [])
  const typedAt = useRef(0)
  const isNextAsked = useRef(false)
  const tellTyping = () => {
    if (isGuest() || Date.now() - typedAt.current < typingEvery) return
    typedAt.current = Date.now()
    read(api.board.threads[':id'].typing.$post({ param: { id } })).catch((error: unknown) => console.error(`cmod-web-ui could not tell the Board you type in ${id}: ${error instanceof Error ? error.message : String(error)}`))
  }
  const reply = useMutation({
    mutationFn: ({ body, draft, answers: ended }: { readonly body: Body; readonly draft: string; readonly answers: readonly string[] | undefined }) => sendReply({ thread: id, channel, to: to?.id ?? null, answers: ended, body, from: { box: draftKey, draft } }),
    onError: () => onRefused?.(),
  })
  const answer = useMutation({ mutationFn: ({ text: words, post }: { readonly text: string; readonly post: BoardMessage }) => sendReply({ thread: id, channel, to: post.id === id ? null : post.id, answers: isQuestion ? [post.id] : undefined, body: { text: agentIn(channel) === undefined ? `@[${post.by.actor}] ${words}` : words } }) })
  const answers = useMemo((): readonly Answer[] => (asking === undefined ? [] : answersOf(asking)), [asking])
  const quick = useQuickAnswers(answers, isEmpty, (picked, isNext) => {
    if (asking === undefined) return
    onAnswer?.(asking.id)
    answer.mutate({ text: picked.text, post: asking })
    if (isNext) onNext?.()
  })
  return (
    <form
      ref={form}
      data-draft={draftKey}
      onKeyDownCapture={(event) => {
        if ((event.target as HTMLElement).closest('[data-link-field]') !== null) return
        isNextAsked.current = event.key === 'Enter' && (event.metaKey || event.ctrlKey)
        if (event.key === 'Escape' && event.currentTarget.querySelector('[aria-expanded=true]') === null) onCancel?.()
        quick.onKeys(event)
        if (to === undefined && event.key === 'Escape' && !event.isPropagationStopped() && !event.nativeEvent.isComposing && event.currentTarget.querySelector('[aria-expanded=true]') === null) {
          event.stopPropagation()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }
      }}
      onFocus={quick.onFocus}
      onBlur={quick.onBlur}
      className={cn('group/box', to === undefined && 'shrink-0 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8')}
      onSubmit={(event) => {
        event.preventDefault()
        const text = draftText(draftKey)
        if (text.trim() === '') return
        onSend()
        const isNext = (event.nativeEvent as SubmitEvent).submitter === null && isNextAsked.current
        reply.mutate({ body: { text: encodeMentions(text, directory) }, draft: text, answers: isQuestion && answers.length > 0 && asking !== undefined ? [asking.id] : undefined })
        if (isNext) onNext?.()
      }}
    >
      <div data-message-card {...attached.zone} className={cn('mx-auto flex max-w-3xl flex-col rounded-xl border border-input bg-card focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
        {quick.list}
        <div className="flex flex-col gap-2 p-2">
          <MessageBox draft={draftKey} onType={tellTyping} placeholder={to !== undefined ? `Reply to ${name}` : isWaitingOnYou(task) ? 'Answer the question' : 'Reply in the thread'} audience={audience} isFocusedFirst={to !== undefined || (isWriting && canTakeCursor())} attached={attached} />
          <AttachedFiles attached={attached} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground/70"><span className="invisible group-focus-within/box:visible pointer-coarse:hidden">{quick.hint}</span></span>
            {onCancel !== undefined && (
              <Button type="button" variant="ghost-muted" size="sm" onClick={onCancel} className="ml-auto">
                Cancel
              </Button>
            )}
            {closes !== undefined && <span className="ml-auto"><CloseButton message={closes} /></span>}
            <SendButton draft={draftKey} title={onNext === undefined ? undefined : 'Reply (↵), or reply and open the next (⌘↵)'} className="press flex items-center gap-1.5 rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
              {reply.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Reply
            </SendButton>
          </div>
        </div>
      </div>
    </form>
  )
}

const threadWidthKey = 'cmod-web-ui:thread-width'

function ThreadMenu({ message, thread, taskItems }: { readonly message: BoardMessage; readonly thread: string; readonly taskItems: readonly Action[] }) {
  const { mark, settle, reminders, copyLink } = useMessageActions(message, thread)
  const level = useThreadLevels()(thread)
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
            threadLevelsItem(thread, level),
            { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
            { label: 'Done', icon: <Check />, onSelect: () => settle.mutate('done') },
            ...(taskItems.length > 0 ? [null, ...taskItems] : []),
          ]}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** E writes a letter while the cursor is in a box. */
const DoneHint = ({ hasKey }: { readonly hasKey: boolean }) => (hasKey && document.activeElement?.closest('input, textarea, [contenteditable]') == null ? 'Done (E)' : 'Done')

/** T3 Code's Settle: a check, on a thread that has a row to clear. */
function DoneButton({ thread, inbox }: { readonly thread: string; readonly inbox: InActivity | undefined }) {
  const hasRow = useShown(queries.activity()).data?.some((row) => row.thread === thread && row.cleared === null) === true
  const done = useMutation({ mutationFn: () => inboxAct(thread, 'done') })
  const onDone = inbox === undefined ? (hasRow ? () => done.mutate() : undefined) : inbox.onDone
  if (onDone === undefined) return null
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Done" onClick={onDone} />}>
        <Check />
      </TooltipTrigger>
      <TooltipPopup>
        <DoneHint hasKey={inbox !== undefined} />
      </TooltipPopup>
    </Tooltip>
  )
}

function ThreadBar({ id, message, taskItems = [], onClose, inbox }: { readonly inbox?: InActivity | undefined; readonly id: string; readonly message?: BoardMessage; readonly taskItems?: readonly Action[]; readonly onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border px-3 pt-[calc(var(--safe-top,env(safe-area-inset-top))+0.375rem)] pb-1.5 lg:pr-3 lg:pl-5">
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Back to the threads" className="-ml-1 lg:hidden">
        <ArrowLeft />
      </Button>
      <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center leading-tight">
        <span className="text-[15px] font-bold">Thread</span>
        {message !== undefined && (
          <Link to="/board" search={{ channel: message.channel, thread: id }} className="w-fit max-w-full truncate text-xs text-muted-foreground no-underline hover:text-foreground hover:underline">
            {channelLabel(message.channel)}
          </Link>
        )}
      </div>
      {inbox?.buttons}
      {message !== undefined && (
        <>
          <DoneButton thread={id} inbox={inbox} />
          <ThreadNotifications thread={id} />
          <ThreadMenu message={message} thread={id} taskItems={taskItems} />
        </>
      )}
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Close the panel" title="Close (Esc)" className="max-lg:hidden">
        <X />
      </Button>
    </div>
  )
}

export function OpenThread({ id, onClose, inbox, move, isWriting = true }: { /** False when the keys that walk a list opened it, so they go on walking. */ readonly isWriting?: boolean; readonly move?: Move; readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity }) {
  return (
    <ThreadPanel move={move}>
      <Part key={id} name="a thread" of={id} plain={() => <PlainThread id={id} onClose={onClose} />}>
        <ThreadPane id={id} onClose={onClose} inbox={inbox} isWriting={isWriting} />
      </Part>
    </ThreadPanel>
  )
}

/** The Board's thread panel on the right. Its left edge drags to resize it, as the sidebar's right edge does, and the width is kept. */
function ThreadPanel({ children, move }: { children: ReactNode; move: Move | undefined }) {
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
    <div ref={panel} onAnimationEnd={(event) => event.target === panel.current && move?.onEnd()} style={{ ['--thread-width' as string]: `${width}px` }} className={cn('flex min-h-0 w-full min-w-0 flex-col border-border bg-background lg:relative lg:w-(--thread-width) lg:shrink-0 lg:border-l', move === undefined ? 'relative' : 'max-lg:absolute max-lg:inset-0 max-lg:z-10', move?.to !== undefined && `screen-over-${move.to}`)}>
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
