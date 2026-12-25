import { RoleBadges } from '../components/role-badges.js'
import { useAuthor, Avatar, useMessageActions, messageItems, useLongPress, pressable, MessageActions, Attachments, Reactions } from '../components/post.js'
import { OpenThread, WorkingRow } from './thread.js'
import { AgentTile } from '../components/agent-look.js'
import { useDirectItems } from '../components/direct-messages.js'
import { askedIn, isDirect, markSeen, openDirect, sendDirect, useDms, useThinking } from '../lib/dms.js'
import { useQuickAnswers } from '../components/answers.js'
import { answersOf, withoutAnswers } from '../../shared/answers.js'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Archive, CheckCheck, Bookmark, ChevronDown, Ellipsis, Hand, ListFilter, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { memo, useCallback, useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react'
import { type BoardMessage, type BoardThreads, type Rule, type ThreadLevel } from '../../shared/board.js'
import { isWaitingOnYou } from '../../shared/blockers.js'
import { LinkOrigin } from '../components/file-preview.js'
import { SkillNames, useSkillsOf } from '../components/skill.js'
import { audienceOf } from '../../shared/skills.js'
import { FillProvider } from '../components/press.js'
import { Markdown } from '../components/markdown.js'
import { PostFiles } from '../lib/files.js'
import { AttachedFiles, useAttachments } from '../components/attach.js'
import { useDirectory } from '../components/mention.js'
import { MessageBox } from '../components/message-box.js'
import { encodeMentions } from '../../shared/mentions.js'
import { ChannelNameDialog, ConfirmDialog, useChannelActions } from '../components/channel-actions.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Input } from '../components/ui/input.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/menu.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { useMarkChannelRead } from '../components/mark-all-read.js'
import { useLevelItems, useThreadLevels } from '../components/notification-settings.js'
import { read } from '../lib/api.js'
import { useDraft, useDrafts } from '../lib/drafts.js'
import { withWords } from '../../shared/quotes.js'
import { useArrived } from '../lib/arrived.js'
import { Asking } from '../components/asked.js'
import { useScreenMotion } from '../lib/screen-motion.js'
import { writeIn } from '../lib/thread-box.js'
import { startThread, type Body } from '../lib/send.js'
import { tabLook } from '../lib/tabs.js'
import { cn } from '../lib/utils.js'
import { sameRules, useFilterThreads, type Listed } from '../lib/filters.js'
import { useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { useKeptScroll } from '../lib/useKeptScroll.js'
import { Age, TimeLabel } from '../components/time.js'
import { plainOf, withoutFrontMatter } from '../lib/text.js'
import { boardRoute } from '../router.js'
import { homeChannel, isBoardHome, postableChannels } from '../../shared/home.js'
import { Loading } from '../components/loading.js'

function dayOf(at: string): string {
  const day = new Date(at)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return 'Today'
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', ...(day.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
}

function useReadMarks() {
  const marks = useShown(queries.readMarks())
  return new Map((marks.data ?? []).map((mark) => [mark.thread, mark]))
}

const foldedMost = 2000

function foldedOf(text: string): string {
  if (text.length <= foldedMost) return text
  const paragraph = text.lastIndexOf('\n\n', foldedMost)
  const word = text.lastIndexOf(' ', foldedMost)
  return text.slice(0, paragraph > foldedMost / 2 ? paragraph : word > foldedMost / 2 ? word : foldedMost)
}

/** Where a folded post ends: after twelve lines, or under the page that stands there, which is never cut. */
function foldOf(element: HTMLElement): { readonly height: number; readonly isAtPage: boolean } {
  const { top } = element.getBoundingClientRect()
  const lines = 12 * Number.parseFloat(getComputedStyle(element).lineHeight)
  const page = [...element.querySelectorAll('.artifact')].map((each) => each.getBoundingClientRect()).find((each) => each.top - top < lines && each.bottom - top > lines)
  return page === undefined ? { height: lines, isAtPage: false } : { height: Math.ceil(page.bottom - top), isAtPage: true }
}

function Folded({ text, from, isSelected }: { readonly text: string; readonly from: BoardMessage; readonly isSelected: boolean }) {
  const [isWhole, setWhole] = useState(false)
  const folded = foldedOf(text)
  const isCut = folded.length < text.length
  const [overflows, setOverflows] = useState(false)
  const [fold, setFold] = useState<ReturnType<typeof foldOf>>()
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = box.current
    if (element === null) return
    const measure = () => {
      const next = foldOf(element)
      setFold((before) => (before?.height === next.height && before.isAtPage === next.isAtPage ? before : next))
      setOverflows(element.scrollHeight > next.height + 2)
    }
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    for (const child of element.children) watcher.observe(child)
    return () => watcher.disconnect()
  }, [])
  return (
    <>
      <div ref={box} style={isWhole || fold?.isAtPage !== true ? undefined : { maxHeight: fold.height }} className={cn('relative text-[15px] leading-[1.46668] text-foreground', !isWhole && 'max-h-[12lh] overflow-hidden')}>
        <LinkOrigin value={{ session: from.author.handle }}>
          <Markdown text={isWhole ? text : folded} from={from} />
        </LinkOrigin>
        {!isWhole && (overflows || isCut) && fold?.isAtPage !== true && <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t to-transparent', isSelected ? 'from-[color-mix(in_oklab,var(--color-background),var(--color-primary)_8%)]' : 'from-background group-hover:from-[color-mix(in_oklab,var(--color-background),var(--color-foreground)_4%)]')} />}
      </div>
      {(overflows || isCut || isWhole) && (
        <button type="button" onClick={() => setWhole(!isWhole)} className="w-fit text-[13px] text-primary hover:underline">
          {isWhole ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}

const StreamMessage = memo(function StreamMessage({ each, isSelected, isUnread, level, isArriving, openThread, showChannel, isTalk = false }: { readonly each: Listed; readonly isSelected: boolean; readonly isUnread: boolean; readonly level: ThreadLevel; readonly isArriving: boolean; readonly openThread: (id: string) => void; readonly showChannel: boolean; readonly isTalk?: boolean }) {
  const onOpen = () => openThread(each.message.id)
  const fill = (words: string) => {
    const { drafts, write } = useDrafts.getState()
    const key = `thread:${each.message.id}`
    write(key, withWords(drafts[key]?.text ?? '', words))
    onOpen()
  }
  const { message, replies, last } = each
  const dms = useDms()
  const { answers, posts } = dms
  const answered = isTalk ? posts.find((other) => other.id === answers[message.id]) : undefined
  const isAsking = isTalk && askedIn(dms, message.channel)?.id === message.id
  const author = useAuthor(message)
  const waiting = isWaitingOnYou(message.task) ? (message.task?.blocked?.reason ?? '') : undefined
  const [isSheetOpen, setSheetOpen] = useState(false)
  const press = useLongPress(() => setSheetOpen(true))
  const actions = useMessageActions(message, message.id)
  const isOwn = message.by.actor === 'person'
  const { names } = useSkillsOf(message.text, audienceOf(message))
  return (
    <SkillNames value={names}>
    <ContextMenu items={messageItems(actions, message, isOwn, onOpen, undefined, level)} isTouchSheet>
    <div
      role="button"
      onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(message.id))}
      tabIndex={-1}
      data-thread={message.id}
      {...press.handlers}
      onClick={(event) => {
        if (press.wasPressed() || isTalk) return
        if ((event.target as HTMLElement).closest('a, button, input, summary, [role=menu]') === null) onOpen()
      }}
      className={cn('group relative flex gap-2', !isTalk && 'cursor-pointer', ' px-4 py-2 md:px-5', pressable, isSelected ? 'bg-primary/8' : 'hover:bg-foreground/4')}
    >
      <span className="mt-1 size-9 shrink-0 self-start">
        <Avatar message={message} name={author} size="large" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="max-w-full truncate text-[15px] font-bold text-foreground">{author}</span>
            <RoleBadges id={message.author.handle} />
          </span>
          {showChannel && <span className="truncate text-xs text-muted-foreground">#{message.channel}</span>}
          <TimeLabel at={message.createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums" />
          {isUnread && <span className="size-2 shrink-0 self-center rounded-full bg-primary" aria-label="Unread" />}
        </div>
        {answered !== undefined && <Answered question={answered} />}
        <FillProvider value={fill}>
          <PostFiles value={message.attachments}><Folded text={withoutFrontMatter(isAsking ? withoutAnswers(message.text) : message.text)} from={message} isSelected={isSelected} /></PostFiles>
        </FillProvider>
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
            {last !== undefined && last !== null && <span className="text-muted-foreground">Last reply <Age at={last.createdAt} /></span>}
          </button>
        )}
      </div>
      <MessageActions message={message} actions={actions} level={level} isOwn={isOwn} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onReply={onOpen} />
    </div>
    </ContextMenu>
    </SkillNames>
  )
})

/** The question a message answers, over the box while it is written and over the message once it is sent. */
function Answered({ question, onTakeOff }: { readonly question: BoardMessage; readonly onTakeOff?: () => void }) {
  return (
    <div data-answers={question.id} className={cn('flex min-w-0 items-center gap-2 border-l-2 border-primary pl-2 text-[13px]', onTakeOff !== undefined && 'mx-2 mt-2')}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-semibold text-primary">{question.author.name}</span>
        <span className="truncate text-muted-foreground">{plainOf(withoutAnswers(question.text).replace(/^@\[person\]\s*/, ''), [])}</span>
      </span>
      {onTakeOff !== undefined && (
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onTakeOff} aria-label="Write about something else" title="Write about something else" className="press flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/8 hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

function ChannelComposer({ channel, onPosted, to }: { readonly to?: string | undefined; readonly channel: string; readonly onPosted: (id: string) => void }) {
  const { text, setText } = useDraft(`channel:${channel}`)
  const directory = useDirectory()
  const attached = useAttachments(text)
  const dms = useDms()
  const asked = to === undefined ? undefined : askedIn(dms, channel)
  const [takenOff, setTakenOff] = useState<string>()
  // The question that stood there when he began to write. One that comes in meanwhile waits for his next message.
  const begun = useRef<BoardMessage | undefined>(asked)
  if (text === '') begun.current = asked
  const asking = begun.current?.id === takenOff || begun.current?.id !== asked?.id ? undefined : begun.current
  const answers = useMemo(() => (asking === undefined ? [] : answersOf(asking)), [asking])
  const quick = useQuickAnswers(answers, text === '', (picked) => void (asking !== undefined && sendDirect(channel, picked.text, null, asking.id)))
  const post = useMutation({
    mutationFn: ({ body, draft }: { readonly body: Body; readonly draft: string }) => (to === undefined ? startThread(channel, body, { box: `channel:${channel}`, draft }) : (setText(''), Promise.resolve(sendDirect(channel, body.text, null, asking?.id ?? null)))),
    onSuccess: (saved) => {
      onPosted(saved.id)
    },
  })
  return (
    <form
      className="group/box shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5"
      onKeyDownCapture={quick.onKeys}
      onFocus={quick.onFocus}
      onBlur={quick.onBlur}
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() !== '') post.mutate({ body: { text: encodeMentions(text, directory) }, draft: text })
      }}
      data-draft={`channel:${channel}`}
    >
      <div data-message-card {...attached.zone} className={cn('flex flex-col rounded-xl border border-input bg-card focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
        {asking !== undefined && <Answered question={asking} onTakeOff={() => setTakenOff(asking.id)} />}
        {quick.list}
        <div className="flex flex-col gap-2 p-2">
        <MessageBox value={text} onChange={setText} placeholder={to === undefined ? `New thread in #${channel}. The first line is its title.` : asking !== undefined ? 'Answer the question' : `Message ${to}`} audience={{ channel }} attached={attached} />
        <AttachedFiles attached={attached} />
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground/70 pointer-coarse:hidden">{to === undefined ? '↵ posts · ⇧↵ new line' : quick.hint}</span>
          <button type="submit" disabled={text.trim() === ''} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
            {to === undefined ? 'Post' : 'Send'}
          </button>
        </div>
        </div>
      </div>
    </form>
  )
}

const homeChannelKey = 'cmod-web-ui:home-channel'

function BoardHome() {
  const navigate = useNavigate({ from: '/board' })
  const channels = useShown(queries.channels())
  const postable = postableChannels(channels.data ?? [])
  const [picked, setPicked] = useState(() => localStorage.getItem(homeChannelKey))
  const channel = homeChannel(postable, picked)
  const { text, setText } = useDraft('home')
  const directory = useDirectory()
  const attached = useAttachments(text)
  const post = useMutation({
    mutationFn: ({ body, draft }: { readonly body: Body; readonly draft: string }) => startThread(channel, body, { box: 'home', draft }),
    onSuccess: (message) => {
      localStorage.setItem(homeChannelKey, channel)
      void navigate({ search: { channel, thread: message.id } })
    },
  })
  const canPost = text.trim() !== '' && channel !== '' && !post.isPending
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
            if (canPost) post.mutate({ body: { text: encodeMentions(text, directory) }, draft: text })
          }}
        >
          <h2 className="text-center text-2xl font-semibold tracking-tight">Post to the Board</h2>
          <div data-message-card {...attached.zone} className={cn('flex flex-col gap-2 rounded-2xl border border-input bg-card px-2 pt-2 pb-2 shadow-sm focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
            <MessageBox value={text} onChange={setText} placeholder="Write a message. The first line is its title." audience={{ channel }} attached={attached} />
            <AttachedFiles attached={attached} />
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
          { label: 'Mark as read', shortcut: 'Esc', icon: <CheckCheck />, isDisabled: markRead.count === 0, onSelect: markRead.mark },
          ...(isDynamic ? [] : [notifications.item]),
          { label: 'Rename channel', icon: <Pencil />, onSelect: () => setAsking('rename') },
          ...(isDynamic ? [] : [{ label: 'Archive channel', icon: <Archive />, onSelect: () => actions.archive.mutate(channel, { onSuccess: onGone }) }]),
          null,
          { label: 'Delete channel', icon: <Trash2 />, isDestructive: true, onSelect: () => setAsking('delete') },
        ]
  const dialogs = (
    <>
      <Asking>{asking === 'save' && (
        <ChannelNameDialog title="Save as a dynamic channel" description="It lists every thread this filter matches, live, on every machine." initial="" action="Save" onDone={(path) => (setAsking(null), path !== null && actions.create.mutate({ path, rules }, { onSuccess: () => onSaved(path) }))} />
      )}</Asking>
      <Asking>{asking === 'rename' && channel !== undefined && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={channel} action="Rename" onDone={(to) => (setAsking(null), to !== null && to !== channel && actions.rename.mutate({ path: channel, to }, { onSuccess: () => onSaved(to) }))} />}</Asking>
      <Asking>{asking === 'delete' && channel !== undefined && (
        <ConfirmDialog title={`Delete #${channel}?`} description={isDynamic ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setAsking(null), isConfirmed && actions.remove.mutate(channel, { onSuccess: onGone }))} />
      )}</Asking>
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

function DirectMenu({ items }: { readonly items: readonly Action[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Direct message actions" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <MenuActions items={items} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function BoardScreen() {
  const search = boardRoute.useSearch()
  return isBoardHome(search) ? <BoardHome /> : <BoardStream />
}

function BoardStream() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const channels = useShown(queries.channels())
  const current = search.channel === undefined ? undefined : channels.data?.find((each) => each.channel === search.channel)
  const isDynamic = current?.rules !== undefined
  const base: readonly Rule[] = search.channel === undefined ? blankRules : (current?.rules ?? [{ channels: [search.channel], labels: [] }])
  const rules = search.rules ?? (search.channel === undefined ? blankRules : [{ channels: [search.channel], labels: [] }])
  const isChanged = search.rules !== undefined && !sameRules(search.rules, base)
  const dms = useDms()
  const thinking = useThinking()
  const direct = isDirect(search.channel) ? dms.directs.find((each) => each.channel === search.channel) : undefined
  const directory = useDirectory()
  const linked = isDirect(search.channel) && direct === undefined ? search.channel.slice(3) : undefined
  const linkedName = linked === undefined ? undefined : linked.startsWith('new_') ? linked.slice(4) : directory.find((each) => each.id === linked)?.name
  useEffect(() => {
    if (linked !== undefined && linkedName !== undefined) openDirect({ id: linked, name: linkedName })
  }, [linked, linkedName])
  const directItems = useDirectItems(direct?.channel, () => void navigate({ search: { view: 'activity' } }))
  const listing = useFilterThreads(rules, { showFinished: search.finished === true, hideReminded: isDynamic })
  const marks = useReadMarks()
  const levelOf = useThreadLevels()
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
  const screens = useScreenMotion(search.thread)
  const { start } = screens
  const [walkedTo, setWalkedTo] = useState<string>()
  const open = useCallback((thread: string | undefined, isWalking = false) => (start(thread), setWalkedTo(isWalking ? thread : undefined), void navigate({ search: (before) => ({ ...before, thread, at: undefined, under: undefined }) }), thread !== undefined && !isWalking && writeIn(thread)), [navigate, start])
  const isArriving = useArrived(place, listing.isPending || listing.isPlaceholder ? undefined : listing.threads.map((each) => each.message))
  const newest = direct === undefined ? undefined : dms.posts.filter((each) => each.channel === direct.channel).at(-1)?.id
  useEffect(() => {
    if (direct === undefined) return
    markSeen(direct.channel)
    requestAnimationFrame(() => streamRef.current !== null && (streamRef.current.scrollTop = streamRef.current.scrollHeight))
  }, [direct?.channel, newest, thinking])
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
      const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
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
      if (event.key === 'Enter' && search.thread !== undefined && target.closest('button, a, [role=button]') === null) return event.preventDefault(), writeIn(search.thread)
      if (step === 0) return
      const found = stream[index === -1 ? (step === 1 ? 0 : stream.length - 1) : Math.min(Math.max(index + step, 0), stream.length - 1)]
      if (found === undefined) return
      event.preventDefault()
      open(found.message.id, true)
      document.querySelector(`[data-thread="${CSS.escape(found.message.id)}"]`)?.scrollIntoView({ block: 'nearest' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const onlyChannel = !isDynamic && rules.length === 1 && rules[0]?.channels.length === 1 ? rules[0].channels[0] : undefined
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-x-clip">
      <Header
        className={screens.under}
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
            {direct === undefined && <button type="button" onClick={() => setEditing(isFolded)} title={ruleText} aria-pressed={!isFolded} className={cn('flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] hover:bg-accent hover:text-foreground', isFolded ? 'text-muted-foreground' : 'bg-accent text-foreground')}>
              <ListFilter className="size-3.5" />
              <span className="max-sm:hidden">Filter</span>
            </button>}
            {direct !== undefined ? <DirectMenu items={directItems} /> : <ChannelMenu menu={channelMenu} isDynamic={isDynamic} isChanged={isChanged} isSaved={search.channel !== undefined} />}
          </div>
        }
      >
        <ContextMenu items={direct === undefined ? channelMenu.items : directItems}>
        <h1 className="flex min-w-0 items-center gap-1.5 truncate font-semibold">
          {isDynamic && <ListFilter className="size-4 shrink-0 text-muted-foreground" />}
          {direct !== undefined && <><AgentTile id={direct.agent} size="row" /><span className="truncate">{direct.name}</span><span className="max-sm:hidden"><RoleBadges id={direct.agent} /></span></>}
          <span className={direct === undefined ? 'truncate' : 'hidden'}>{search.channel === undefined ? 'New dynamic channel' : isDynamic ? search.channel : `#${search.channel}`}</span>
        </h1>
        </ContextMenu>
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', screens.under)}>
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
          <div role="tablist" className={cn('flex shrink-0 items-center gap-1 border-b border-border px-2 md:px-3', direct !== undefined && 'hidden')}>
            {([false, true] as const).map((isClosed) => (
              <button key={String(isClosed)} type="button" role="tab" data-closed={isClosed} aria-selected={(search.finished === true) === isClosed} onClick={() => void navigate({ search: (before) => ({ ...before, finished: isClosed ? true : undefined }), replace: true })} className={tabLook((search.finished === true) === isClosed)}>
                {isClosed ? 'Closed' : 'Open'}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground tabular-nums">{isClosed ? listing.counts.closed : listing.counts.open}</span>
              </button>
            ))}
          </div>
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
                    isTalk={direct !== undefined}
                    each={each}
                    isSelected={each.message.id === search.thread}
                    isUnread={(marks.get(each.message.id)?.unread ?? 0) > 0}
                    level={levelOf(each.message.id)}
                    openThread={open}
                    isArriving={isArriving(each.message)}
                  />
                ))}
              </section>
            ))}
            {direct !== undefined && thinking.includes(direct.channel) && <WorkingRow agent={direct.agent} name={direct.name} does="thinking" />}
            {direct !== undefined && shown.length === 0 && words === '' && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">This conversation is between you and {direct.name}.</p>}
            {(direct === undefined || words !== '') && !listing.isPending && !listing.isPlaceholder && listing.error === null && shown.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{words === '' && search.rules === undefined ? (search.finished === true ? 'No closed threads.' : 'No open threads.') : 'No thread matches this filter.'}</p>}
          </div>
          {search.channel !== undefined && !isDynamic && search.rules === undefined && !search.channel.includes(':') && <ChannelComposer key={search.channel} channel={search.channel} to={direct?.name} onPosted={(id) => direct === undefined && open(id)} />}
        </div>
        {screens.shown !== undefined && <OpenThread id={screens.shown} isWriting={screens.shown !== walkedTo} onClose={() => open(undefined)} move={screens.move} />}
      </div>
    </div>
  )
}
