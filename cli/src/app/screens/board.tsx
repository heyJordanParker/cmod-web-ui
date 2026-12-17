import * as Dialog from '@radix-ui/react-dialog'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Ban, Bookmark, Check, ChevronDown, Circle, CircleDashed, CircleDot, CircleSlash, Ellipsis, Hand, ListFilter, Loader2, Paperclip, Pencil, Plus, Search, SmilePlus, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { BoardMessage, Filter, Rule, Task } from '../../shared/board.js'
import { InboxThread, inboxIdOf } from '../components/inbox-thread.js'
import { Markdown } from '../components/markdown.js'
import { ArtifactAttachment, ImageAttachment } from '../components/rich.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { sameRules, useFilterThreads, type Listed } from '../lib/filters.js'
import { revisionOf } from '../lib/inbox.js'
import { queries, queryClient } from '../lib/query.js'
import { ago, clock } from '../lib/time.js'
import { boardRoute } from '../router.js'

const menuItem = 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-hover'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['board'] })

const withoutFrontMatter = (text: string) => (text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text)

const titleOf = (text: string) => withoutFrontMatter(text).split('\n').find((line) => line.trim() !== '')?.replace(/^#+\s*/, '') ?? ''

const bodyOf = (text: string) => {
  const lines = withoutFrontMatter(text).split('\n')
  const first = lines.findIndex((line) => line.trim() !== '')
  return lines
    .slice(first + 1)
    .join('\n')
    .trim()
}

const isWaitingOnYou = (task: Task | undefined) => task?.state === 'blocked' && task.blocked?.kind === 'jordan'

const isDone = (task: Task | undefined) => task !== undefined && ['completed', 'canceled', 'failed'].includes(task.state)

const stateNames: Readonly<Record<string, string>> = { ready: 'Ready', waiting: 'Waiting', claimed: 'In progress', blocked: 'Blocked', completed: 'Done', canceled: 'Canceled', failed: 'Failed' }

function StateIcon({ task }: { readonly task: Task | undefined }) {
  if (task === undefined) return <Circle className="size-3.5 shrink-0 text-faint" aria-label="Post" />
  if (isWaitingOnYou(task)) return <Hand className="size-3.5 shrink-0 text-needs" aria-label="Waiting on you" />
  const icon: Readonly<Record<string, ReactNode>> = {
    ready: <CircleDashed className="size-3.5 shrink-0 text-muted" aria-label="Ready" />,
    waiting: <CircleDashed className="size-3.5 shrink-0 text-faint" aria-label="Waiting" />,
    claimed: <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" />,
    blocked: <CircleSlash className="size-3.5 shrink-0 text-danger" aria-label="Blocked" />,
    completed: <Check className="size-3.5 shrink-0 text-working" aria-label="Done" />,
    canceled: <Ban className="size-3.5 shrink-0 text-faint" aria-label="Canceled" />,
    failed: <X className="size-3.5 shrink-0 text-danger" aria-label="Failed" />,
  }
  return icon[task.state] ?? <Circle className="size-3.5 shrink-0 text-faint" />
}

function LabelChip({ name, value, onRemove }: { readonly name: string; readonly value: string; readonly onRemove?: (() => void) | undefined }) {
  const title = useSessionTitle(value)
  const shown = name === 'owner' || name === 'wake' ? title : (name === 'due' || name === 'snoozed' || name === 'removed') && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : value
  return (
    <span className="group/chip inline-flex max-w-full items-center gap-1 rounded-md border border-line bg-panel px-1.5 py-0.5 text-[11px] text-muted">
      <span className="text-faint">{name}</span>
      <span className="truncate text-fg">{shown}</span>
      {onRemove !== undefined && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="text-faint opacity-0 group-hover/chip:opacity-100 hover:text-danger focus-visible:opacity-100 max-md:opacity-60">
          <X className="size-3" />
        </button>
      )}
    </span>
  )
}

const sessionId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/

const activeAt = (each: Listed) => each.last?.createdAt ?? each.message.createdAt

function dayOf(at: string): string {
  const day = new Date(at)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return 'Today'
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', ...(day.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
}

function useSessionTitle(id: string): string {
  const sessions = useQuery(queries.sessions())
  if (!sessionId.test(id)) return id
  return sessions.data?.find((session) => session.id === id)?.title || id.slice(0, 8)
}

function useAuthor(message: BoardMessage): string {
  const title = useSessionTitle(message.author.name)
  return isPersonAuthor(message) ? 'Jordan' : title
}

const isPersonAuthor = (message: BoardMessage) => message.author.kind === 'person' || message.author.handle === 'person'

const hues = [20, 60, 100, 150, 200, 250, 290, 330]

function Avatar({ message, name, size }: { readonly message: BoardMessage; readonly name: string; readonly size: 'small' | 'large' }) {
  const hue = hues[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % hues.length] ?? 250
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center font-semibold uppercase', size === 'large' ? 'size-8 rounded-lg text-[13px]' : 'size-6 rounded-full text-[11px]', isPersonAuthor(message) ? 'bg-accent text-accent-fg' : 'text-white/90')}
      style={isPersonAuthor(message) ? undefined : { backgroundColor: `oklch(0.42 0.09 ${hue})` }}
    >
      {name.slice(0, 1)}
    </span>
  )
}

const shownLabel = (name: string, value: string) => name !== 'unread' && !name.includes('.') && value.length <= 32 && !sessionId.test(value)

function StreamMessage({ each, isSelected, onOpen, pick, showChannel }: { readonly each: Listed; readonly isSelected: boolean; readonly onOpen: () => void; readonly showChannel: boolean; readonly pick?: { readonly isPicked: boolean; readonly isPicking: boolean; readonly toggle: () => void } | undefined }) {
  const { message, replies, last } = each
  const [isWhole, setWhole] = useState(false)
  const waiting = isWaitingOnYou(message.task)
  const labels = Object.entries(message.labels).filter(([name, value]) => shownLabel(name, value))
  const author = useAuthor(message)
  const isUnread = message.labels['unread'] !== undefined
  const whole = bodyOf(message.text)
  const fence = whole.search(/^\s*(```|~~~)/m)
  const body = isWhole || fence === -1 ? whole : whole.slice(0, fence).trimEnd()
  const showBody = body !== '' && !(waiting && message.task?.blocked != null)
  return (
    <div
      role="button"
      tabIndex={-1}
      data-thread={message.id}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a, button, input, summary') === null) onOpen()
      }}
      className={cn('group relative flex cursor-pointer gap-3 px-5 py-2.5 [contain-intrinsic-size:auto_120px] [content-visibility:auto]', isSelected ? 'bg-accent/10 shadow-[inset_2px_0_0_var(--color-accent)]' : 'hover:bg-hover')}
    >
      <span className="relative mt-0.5 size-8 shrink-0 self-start">
        <span className={cn('block', pick !== undefined && (pick.isPicking ? 'invisible' : 'group-hover:invisible'))}>
          <Avatar message={message} name={author} size="large" />
        </span>
        {pick !== undefined && (
          <input type="checkbox" aria-label="Select" checked={pick.isPicked} onChange={pick.toggle} className={cn('absolute inset-0 m-auto size-4 cursor-pointer accent-accent', !pick.isPicking && 'opacity-0 group-hover:opacity-100')} />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline gap-2 text-[13px]">
          <span className="truncate font-semibold text-fg">{author}</span>
          {showChannel && <span className="truncate text-faint">#{message.channel}</span>}
          <span className="shrink-0 text-xs text-faint tabular-nums" title={new Date(activeAt(each)).toLocaleString()}>
            {clock(activeAt(each))}
          </span>
          {isUnread && <span className="size-2 shrink-0 self-center rounded-full bg-accent" aria-label="Unread" />}
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-1">
            <StateIcon task={message.task} />
          </span>
          <span className={cn('min-w-0 text-[15px] leading-snug font-semibold', isDone(message.task) ? 'text-muted' : 'text-fg')}>{titleOf(message.text) || '(no text)'}</span>
        </div>
        {waiting && message.task?.blocked != null && <p className="line-clamp-3 text-[14px] text-needs">{message.task.blocked.reason}</p>}
        {showBody && (
          <div className={cn('preview relative text-[14px] text-fg/90', !isWhole && 'max-h-[4.5lh] overflow-hidden')}>
            <Markdown text={body} />
            {!isWhole && <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t to-transparent', isSelected ? 'from-[color-mix(in_oklab,var(--color-bg),var(--color-accent)_10%)]' : 'from-bg group-hover:from-hover')} />}
          </div>
        )}
        {showBody && (whole.length > 240 || fence !== -1) && (
          <button type="button" onClick={() => setWhole(!isWhole)} className="w-fit text-[13px] text-accent hover:underline">
            {isWhole ? 'Show less' : 'Show more'}
          </button>
        )}
        <Attachments message={message} />
        {(labels.length > 0 || replies > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-faint">
            {replies > 0 && (
              <button type="button" onClick={onOpen} className="mr-1 font-medium text-accent hover:underline">
                {replies} {replies === 1 ? 'reply' : 'replies'}
              </button>
            )}
            {replies > 0 && last !== undefined && last !== null && <span className="mr-1">Last reply {ago(last.createdAt)}</span>}
            {labels.map(([name, value]) => (
              <LabelChip key={name} name={name} value={value} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

function Attachments({ message }: { readonly message: BoardMessage }) {
  if (message.attachments.length === 0) return null
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      {message.attachments.map((attachment) => {
        const href = `/api/board/attachments/${encodeURIComponent(attachment.id)}`
        const isPdf = attachment.type === 'application/pdf' || /\.pdf$/i.test(attachment.name)
        if (attachment.type.startsWith('image/')) return <ImageAttachment key={attachment.id} href={href} name={attachment.name} />
        if (isPdf || attachment.type === 'text/html' || /\.html?$/i.test(attachment.name)) return <ArtifactAttachment key={attachment.id} href={href} name={attachment.name} size={sizeOf(attachment.size)} isPdf={isPdf} />
        return (
          <a key={attachment.id} href={href} target="_blank" rel="noreferrer" className="flex w-fit max-w-full items-center gap-2 rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:bg-hover hover:text-fg">
            <Paperclip className="size-3.5 shrink-0" />
            <span className="truncate">{attachment.name}</span>
            <span className="shrink-0 text-faint">{sizeOf(attachment.size)}</span>
          </a>
        )
      })}
    </div>
  )
}

function useReact(message: BoardMessage) {
  return useMutation({ mutationFn: ({ emoji, remove }: { readonly emoji: string; readonly remove: boolean }) => read(api.board.messages[':id'].react.$post({ param: { id: message.id }, json: { emoji, remove } })), onSettled: refresh })
}

const glyphs: Readonly<Record<string, string>> = { thumbs_up: '👍', check: '✅', eyes: '👀', heart: '❤️', party: '🎉' }

const isMine = (value: unknown) => Array.isArray(value) && value.includes('person')

function Reactions({ message }: { readonly message: BoardMessage }) {
  const react = useReact(message)
  const entries = Object.entries(message.reactions)
  if (entries.length === 0) return null
  return (
    <div className="mt-1 flex items-center gap-1">
      {entries.map(([emoji, value]) => (
        <button key={emoji} type="button" onClick={() => react.mutate({ emoji, remove: isMine(value) })} className={cn('rounded-full border px-1.5 text-xs', isMine(value) ? 'border-accent/50 bg-accent/10' : 'border-line')}>
          {glyphs[emoji] ?? `:${emoji}:`} {Array.isArray(value) ? value.length : ''}
        </button>
      ))}
    </div>
  )
}

function ReactButton({ message }: { readonly message: BoardMessage }) {
  const react = useReact(message)
  return (
    <Menu.Root>
      <Menu.Trigger aria-label="React" className="rounded-md p-1 text-faint opacity-0 group-hover/message:opacity-100 hover:bg-hover hover:text-fg data-[state=open]:opacity-100 max-md:opacity-60">
        <SmilePlus className="size-3.5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className="z-50 flex gap-0.5 rounded-xl border border-line bg-panel p-1 shadow-xl">
          {Object.entries(glyphs).map(([emoji, glyph]) => (
            <Menu.Item key={emoji} onSelect={() => react.mutate({ emoji, remove: false })} className="cursor-pointer rounded-md px-1.5 py-1 outline-none data-[highlighted]:bg-hover">
              {glyph}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

function MessageView({ message, isRoot }: { readonly message: BoardMessage; readonly isRoot: boolean }) {
  const [editing, setEditing] = useState<string | null>(null)
  const edit = useMutation({
    mutationFn: (text: string) => read(api.board.messages[':id'].edit.$post({ param: { id: message.id }, json: { text } })),
    onSuccess: () => setEditing(null),
    onSettled: refresh,
  })
  const isOwn = message.by.actor === 'person'
  const author = useAuthor(message)
  const labels = Object.entries(message.labels)
  return (
    <div className="group/message flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-[13px]">
        <Avatar message={message} name={author} size="small" />
        <span className="font-medium text-fg">{author}</span>
        <span className="text-faint" title={message.createdAt}>
          {ago(message.createdAt)}
          {message.editedAt !== null && ' · edited'}
        </span>
        {!isRoot && labels.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {labels.map(([name, value]) => (
              <LabelChip key={name} name={name} value={value} />
            ))}
          </span>
        )}
        <span className="ml-auto flex items-center">
          {isOwn && editing === null && (
            <button type="button" onClick={() => setEditing(message.text)} aria-label="Edit" className="rounded-md p-1 text-faint opacity-0 group-hover/message:opacity-100 hover:bg-hover hover:text-fg max-md:opacity-60">
              <Pencil className="size-3.5" />
            </button>
          )}
          <ReactButton message={message} />
        </span>
      </div>
      <div className="pl-8">
        {editing !== null ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              edit.mutate(editing)
            }}
          >
            <textarea value={editing} onChange={(event) => setEditing(event.target.value)} rows={4} className="field-sizing-content w-full resize-none rounded-lg border border-input bg-panel p-2 text-[14px] outline-none focus:border-accent/60" />
            {edit.isError && <p className="text-[13px] text-danger">{edit.error.message}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={edit.isPending} className="rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg">
                Save
              </button>
              <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-line px-3 py-1 text-[13px] hover:bg-hover">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <Markdown text={isRoot ? bodyOf(message.text) : message.text} />
        )}
        <Attachments message={message} />
        <Reactions message={message} />
      </div>
    </div>
  )
}

function LabelEditor({ message }: { readonly message: BoardMessage }) {
  const [adding, setAdding] = useState<string | null>(null)
  const label = useMutation({
    mutationFn: (change: { readonly set?: Record<string, string>; readonly unset?: string[] }) => read(api.board.threads[':id'].labels.$post({ param: { id: message.id }, json: change })),
    onSuccess: () => setAdding(null),
    onSettled: refresh,
  })
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {Object.entries(message.labels).map(([name, value]) => (
        <LabelChip key={name} name={name} value={value} onRemove={name.startsWith('board.') ? undefined : () => label.mutate({ unset: [name] })} />
      ))}
      {adding === null ? (
        <button type="button" onClick={() => setAdding('')} className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-1.5 py-0.5 text-[11px] text-faint hover:text-fg">
          <Plus className="size-3" /> Label
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const [name = '', ...rest] = adding.split('=')
            if (name.trim() !== '' && rest.length > 0) label.mutate({ set: { [name.trim()]: rest.join('=').trim() } })
          }}
        >
          <input autoFocus value={adding} onChange={(event) => setAdding(event.target.value)} onBlur={() => adding === '' && setAdding(null)} placeholder="stage=review" className="w-40 rounded-md border border-input bg-panel px-1.5 py-0.5 text-[12px] outline-none focus:border-accent/60" />
        </form>
      )}
      {label.isError && <span className="text-xs text-danger">{label.error.message}</span>}
    </div>
  )
}

function ThreadPane({ id }: { readonly id: string }) {
  const thread = useQuery(queries.thread(id))
  const [text, setText] = useState('')
  const [canceling, setCanceling] = useState<string | null>(null)
  const reply = useMutation({
    mutationFn: (words: string) => read(api.board.threads[':id'].replies.$post({ param: { id }, json: { text: words } })),
    onSuccess: () => setText(''),
    onSettled: refresh,
  })
  const unblock = useMutation({ mutationFn: () => read(api.board.tasks[':id'].unblock.$post({ param: { id } })), onSettled: refresh })
  const cancel = useMutation({ mutationFn: (reason: string) => read(api.board.tasks[':id'].cancel.$post({ param: { id }, json: { reason } })), onSuccess: () => setCanceling(null), onSettled: refresh })
  useEffect(() => {
    const element = document.querySelector('#thread-end')
    element?.scrollIntoView({ block: 'end' })
  }, [thread.data?.replies.length])
  const cardRef = useRef<HTMLDivElement>(null)
  const [isCardSeen, setCardSeen] = useState(false)
  const hasCard = thread.data?.message.task?.blocked != null
  useEffect(() => {
    const card = cardRef.current
    if (card === null) return
    const watcher = new IntersectionObserver(([entry]) => setCardSeen(entry?.isIntersecting ?? false))
    watcher.observe(card)
    return () => watcher.disconnect()
  }, [hasCard])
  if (thread.isPending) return <div className="flex flex-1 items-center justify-center text-faint">Reading the thread…</div>
  if (thread.isError) return <div className="flex flex-1 items-center justify-center px-6 text-danger">{thread.error.message}</div>
  const { message, replies } = thread.data
  const task = message.task
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-5 md:px-8 md:py-8">
          <header className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span>{message.channel}</span>
              <span className="text-faint">·</span>
              <span className="font-mono text-xs text-faint">{message.id.split('-').at(-1)}</span>
              {task !== undefined && (
                <span className="flex items-center gap-1.5 rounded-md border border-line px-1.5 py-0.5 text-xs">
                  <StateIcon task={task} />
                  {isWaitingOnYou(task) ? 'Waiting on you' : (stateNames[task.state] ?? task.state)}
                </span>
              )}
              {task !== undefined && !isDone(task) && (
                <Menu.Root>
                  <Menu.Trigger aria-label="Task actions" className="ml-auto rounded-md p-1 text-muted hover:bg-hover hover:text-fg">
                    <Ellipsis className="size-4" />
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Content align="end" sideOffset={6} className="z-50 min-w-44 rounded-xl border border-line bg-panel p-1 shadow-xl">
                      {task.state === 'blocked' && (
                        <Menu.Item className={menuItem} onSelect={() => unblock.mutate()}>
                          <Circle className="size-4 text-muted" /> Unblock
                        </Menu.Item>
                      )}
                      <Menu.Item className={menuItem} onSelect={() => setCanceling('')}>
                        <Ban className="size-4 text-muted" /> Cancel the task
                      </Menu.Item>
                    </Menu.Content>
                  </Menu.Portal>
                </Menu.Root>
              )}
            </div>
            <h1 className="text-[22px] leading-tight font-semibold tracking-tight">{titleOf(message.text)}</h1>
            <LabelEditor message={message} />
          </header>
          {task?.blocked != null && (
            <div ref={cardRef} className={cn('rounded-lg border px-3 py-2', isWaitingOnYou(task) ? 'border-needs/40 bg-needs/5' : 'border-line bg-panel')}>
              <div className="mb-0.5 text-xs font-medium text-faint">Waits on {task.blocked.kind ?? 'an answer'}</div>
              <p className="text-[14px] text-fg">{task.blocked.reason}</p>
            </div>
          )}
          {(task?.result != null || task?.reason != null) && (
            <div className="rounded-lg border border-line bg-panel px-3 py-2 text-[14px]">
              <div className="mb-0.5 text-xs font-medium text-faint">{task.state === 'completed' ? 'Result' : 'Reason'}</div>
              <Markdown text={task.result ?? task.reason ?? ''} />
            </div>
          )}
          {unblock.isError && <p className="text-[13px] text-danger">{unblock.error.message}</p>}
          <MessageView message={message} isRoot />
          {replies.length > 0 && (
            <div className="flex flex-col gap-5 border-t border-line pt-5">
              {replies.map((each) => (
                <MessageView key={each.id} message={each} isRoot={false} />
              ))}
            </div>
          )}
          <div id="thread-end" />
        </div>
      </div>
      <form
        className="shrink-0 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8"
        onSubmit={(event) => {
          event.preventDefault()
          if (text.trim() !== '') reply.mutate(text)
        }}
      >
        {isWaitingOnYou(task) && task?.blocked != null && !isCardSeen && <p className="mx-auto mb-2 line-clamp-2 max-w-3xl rounded-lg border border-needs/40 bg-needs/5 px-3 py-1.5 text-[13px] text-needs">{task.blocked.reason}</p>}
        <div className="mx-auto flex max-w-3xl flex-col gap-2 rounded-xl border border-input bg-panel p-2 focus-within:border-accent/60">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit()
            }}
            rows={2}
            placeholder={isWaitingOnYou(task) ? 'Answer the question' : 'Reply in the thread'}
            className="field-sizing-content max-h-72 min-h-12 resize-none bg-transparent px-1.5 text-[14px] outline-none placeholder:text-faint"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-faint">{reply.isError ? <span className="text-danger">{reply.error.message}</span> : '⌘↵ sends'}</span>
            <button type="submit" disabled={text.trim() === '' || reply.isPending} className="press flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg disabled:opacity-40">
              {reply.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Reply
            </button>
          </div>
        </div>
      </form>
      <Dialog.Root open={canceling !== null} onOpenChange={(open) => !open && setCanceling(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed top-1/3 left-1/2 z-50 flex w-[min(440px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-line bg-panel p-5">
            <Dialog.Title className="font-semibold">Cancel this task?</Dialog.Title>
            <Dialog.Description className="text-muted">The thread stays. Its task closes as canceled with your reason.</Dialog.Description>
            <input autoFocus value={canceling ?? ''} onChange={(event) => setCanceling(event.target.value)} placeholder="Why it is dropped" className="rounded-md border border-input bg-bg px-2.5 py-1.5 outline-none focus:border-accent/60" />
            {cancel.isError && <p className="text-[13px] text-danger">{cancel.error.message}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close className="rounded-md border border-line px-3 py-1.5 hover:bg-hover">Keep it</Dialog.Close>
              <button type="button" disabled={(canceling ?? '').trim() === '' || cancel.isPending} onClick={() => cancel.mutate(canceling ?? '')} className="rounded-md bg-danger px-3 py-1.5 font-medium text-white disabled:opacity-40">
                Cancel the task
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

function ChannelComposer({ channel, onPosted }: { readonly channel: string; readonly onPosted: (id: string) => void }) {
  const [text, setText] = useState('')
  const post = useMutation({
    mutationFn: (words: string) => read(api.board.threads.$post({ json: { channel, text: words } })),
    onSuccess: (message) => {
      setText('')
      onPosted(message.id)
    },
    onSettled: refresh,
  })
  return (
    <form
      className="shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() !== '') post.mutate(text)
      }}
    >
      <div className="flex flex-col gap-2 rounded-xl border border-input bg-panel p-2 focus-within:border-accent/60">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit()
          }}
          rows={2}
          placeholder={`New thread in #${channel}. The first line is its title.`}
          className="field-sizing-content max-h-72 min-h-12 resize-none bg-transparent px-1.5 text-[14px] outline-none placeholder:text-faint"
        />
        {post.isError && <p className="px-1.5 text-[13px] text-danger">{post.error.message}</p>}
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-faint">⌘↵ posts</span>
          <button type="submit" disabled={text.trim() === '' || post.isPending} className="press rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg disabled:opacity-40">
            Post
          </button>
        </div>
      </div>
    </form>
  )
}

function ChannelPicker({ rule, known, onChange }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void }) {
  const [typed, setTyped] = useState('')
  const listed = [...new Set([...rule.channels, ...known])]
  const toggle = (channel: string) => onChange({ ...rule, channels: rule.channels.includes(channel) ? rule.channels.filter((each) => each !== channel) : [...rule.channels, channel] })
  return (
    <Menu.Root>
      <Menu.Trigger className="flex max-w-56 items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-[12px] hover:bg-hover">
        <span className="truncate">{rule.channels.length === 0 ? 'Every channel' : rule.channels.join(', ')}</span>
        <ChevronDown className="size-3 shrink-0 text-muted" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="start" sideOffset={6} className="z-50 max-h-[60vh] min-w-60 overflow-y-auto rounded-xl border border-line bg-panel p-1 shadow-xl">
          <Menu.CheckboxItem checked={rule.channels.length === 0} onSelect={(event) => (event.preventDefault(), onChange({ ...rule, channels: [] }))} className={menuItem}>
            <span className="w-4">{rule.channels.length === 0 && <Check className="size-3.5" />}</span> Every channel
          </Menu.CheckboxItem>
          <Menu.Separator className="my-1 h-px bg-line" />
          {listed.map((channel) => (
            <Menu.CheckboxItem key={channel} checked={rule.channels.includes(channel)} onSelect={(event) => (event.preventDefault(), toggle(channel))} className={menuItem}>
              <span className="w-4">{rule.channels.includes(channel) && <Check className="size-3.5" />}</span> {channel}
            </Menu.CheckboxItem>
          ))}
          <form
            className="p-1"
            onSubmit={(event) => {
              event.preventDefault()
              if (typed.trim() !== '' && !rule.channels.includes(typed.trim())) onChange({ ...rule, channels: [...rule.channels, typed.trim()] })
              setTyped('')
            }}
          >
            <input value={typed} onChange={(event) => setTyped(event.target.value)} onKeyDown={(event) => event.stopPropagation()} placeholder="Another channel" className="w-full rounded-md border border-input bg-bg px-2 py-1 text-[12px] outline-none focus:border-accent/60" />
          </form>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

function RuleRow({ rule, known, onChange, onRemove }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void; readonly onRemove?: (() => void) | undefined }) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ChannelPicker rule={rule} known={known} onChange={onChange} />
      {rule.labels.map((word) => (
        <span key={word} className="inline-flex items-center gap-1 rounded-md border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[11px] text-fg">
          {word}
          <button type="button" aria-label={`Remove ${word}`} onClick={() => onChange({ ...rule, labels: rule.labels.filter((each) => each !== word) })} className="text-faint hover:text-danger">
            <X className="size-3" />
          </button>
        </span>
      ))}
      {typed === null ? (
        <button type="button" onClick={() => setTyped('')} className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-1.5 py-0.5 text-[11px] text-faint hover:text-fg">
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
          <input autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} onBlur={(event) => event.currentTarget.form?.requestSubmit()} placeholder="stage=review|build" className="w-44 rounded-md border border-input bg-panel px-1.5 py-0.5 font-mono text-[11px] outline-none focus:border-accent/60" />
        </form>
      )}
      {onRemove !== undefined && (
        <button type="button" aria-label="Remove this rule" onClick={onRemove} className="ml-auto rounded-md p-0.5 text-faint hover:text-danger">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

const blankRules: readonly Rule[] = [{ channels: [], labels: [] }]

function SaveFilter({ filters, saved, rules, isNew, onSaved }: { readonly filters: readonly Filter[]; readonly saved: Filter | undefined; readonly rules: readonly Rule[]; readonly isNew: boolean; readonly onSaved: (id: string | undefined) => void }) {
  const [naming, setNaming] = useState<{ readonly name: string; readonly isRename: boolean } | null>(null)
  const save = useMutation({
    mutationFn: (next: readonly Filter[]) => read(api.board.filters.$put({ json: [...next] })),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['filters'] }),
  })
  const isChanged = saved !== undefined && !sameRules(saved.rules, rules)
  const saveAs = (name: string) => {
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'filter'}-${Date.now().toString(36)}`
    save.mutate([...filters, { id, name, rules: [...rules] }], { onSuccess: () => (setNaming(null), onSaved(id)) })
  }
  return (
    <div className="flex items-center gap-1.5">
      {save.isError && <span className="max-w-48 truncate text-xs text-danger">{save.error.message}</span>}
      {isChanged && (
        <button type="button" onClick={() => save.mutate(filters.map((each) => (each.id === saved.id ? { ...each, rules: [...rules] } : each)), { onSuccess: () => onSaved(saved.id) })} className="press rounded-md bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-fg">
          Save
        </button>
      )}
      {isNew && (
        <button type="button" onClick={() => setNaming({ name: '', isRename: false })} className="press flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-fg">
          <Bookmark className="size-3.5" /> Save view
        </button>
      )}
      <Menu.Root>
        <Menu.Trigger aria-label="View actions" className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
          <Ellipsis className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={6} className="z-50 min-w-48 rounded-xl border border-line bg-panel p-1 shadow-xl">
            <Menu.Item className={menuItem} onSelect={() => setNaming({ name: '', isRename: false })}>
              <Bookmark className="size-4 text-muted" /> Save as a new view
            </Menu.Item>
            {saved !== undefined && (
              <>
                <Menu.Item className={menuItem} onSelect={() => setNaming({ name: saved.name, isRename: true })}>
                  <Pencil className="size-4 text-muted" /> Rename
                </Menu.Item>
                <Menu.Item className={menuItem} onSelect={() => save.mutate(filters.filter((each) => each.id !== saved.id), { onSuccess: () => onSaved(undefined) })}>
                  <X className="size-4 text-muted" /> Delete this view
                </Menu.Item>
              </>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      <Dialog.Root open={naming !== null} onOpenChange={(open) => !open && setNaming(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed top-1/3 left-1/2 z-50 flex w-[min(400px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-line bg-panel p-5">
            <Dialog.Title className="font-semibold">{naming?.isRename === true ? 'Rename the view' : 'Save the view'}</Dialog.Title>
            <Dialog.Description className="text-[13px] text-muted">It shows in the sidebar on every browser.</Dialog.Description>
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault()
                const name = (naming?.name ?? '').trim()
                if (name === '') return
                if (naming?.isRename === true && saved !== undefined) save.mutate(filters.map((each) => (each.id === saved.id ? { ...each, name } : each)), { onSuccess: () => setNaming(null) })
                else saveAs(name)
              }}
            >
              <input autoFocus value={naming?.name ?? ''} onChange={(event) => setNaming({ name: event.target.value, isRename: naming?.isRename ?? false })} placeholder="Name" className="rounded-md border border-input bg-bg px-2.5 py-1.5 outline-none focus:border-accent/60" />
              <div className="flex justify-end gap-2">
                <Dialog.Close className="rounded-md border border-line px-3 py-1.5 hover:bg-hover">Cancel</Dialog.Close>
                <button type="submit" disabled={(naming?.name ?? '').trim() === '' || save.isPending} className="press rounded-md bg-accent px-3 py-1.5 font-medium text-accent-fg disabled:opacity-40">
                  Save
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

export function BoardScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const channels = useQuery(queries.channels())
  const filters = useQuery(queries.filters())
  const saved = filters.data?.find((each) => each.id === search.filter)
  const rules = search.rules ?? saved?.rules ?? blankRules
  const listing = useFilterThreads(rules)
  const [isEditing, setEditing] = useState(false)
  const [picked, setPicked] = useState<readonly string[]>([])
  const inbox = useQuery(queries.inbox())
  const [typed, setTyped] = useState('')
  const words = typed.trim().toLowerCase()
  const shown = words === '' ? listing.threads : listing.threads.filter(({ message }) => `${message.channel}\n${message.author.name}\n${message.text}`.toLowerCase().includes(words))
  const stream = shown.toReversed()
  const days = stream.reduce<{ day: string; threads: Listed[] }[]>((groups, each) => {
    const day = dayOf(activeAt(each))
    const group = groups.at(-1)
    if (group?.day === day) group.threads.push(each)
    else groups.push({ day, threads: [each] })
    return groups
  }, [])
  const streamRef = useRef<HTMLDivElement>(null)
  const isBareChannel = saved === undefined && rules.length === 1 && rules[0]?.channels.length === 1 && rules[0].labels.length === 0
  const isFolded = !isEditing && ((saved !== undefined && search.rules === undefined) || isBareChannel)
  const isNew = saved === undefined && !isBareChannel
  const ruleText = rules.map((rule) => [rule.channels.length === 0 ? 'every channel' : rule.channels.join(', '), ...rule.labels].join(' · ')).join('  or  ')
  const known = (channels.data ?? []).map((each) => each.channel)
  const setRules = (next: readonly Rule[]) => void navigate({ search: (before) => ({ ...before, rules: saved !== undefined && sameRules(saved.rules, next) ? undefined : [...next] }) })
  const open = (thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) })
  const next = () => {
    const index = stream.findIndex((each) => each.message.id === search.thread)
    open(stream.find((each, at) => each.message.id !== search.thread && at > index)?.message.id ?? stream.findLast((each) => each.message.id !== search.thread)?.message.id)
  }
  const place = JSON.stringify([search.filter, search.rules, typed])
  useEffect(() => setEditing(false), [search.filter])
  useEffect(() => {
    if (search.thread === undefined) return
    const frame = requestAnimationFrame(() => document.querySelector(`[data-thread="${CSS.escape(search.thread ?? '')}"]`)?.scrollIntoView({ block: 'nearest' }))
    return () => cancelAnimationFrame(frame)
  }, [search.thread])
  useEffect(() => {
    const element = streamRef.current
    if (element === null || listing.isPending) return
    const selected = search.thread === undefined ? null : element.querySelector(`[data-thread="${CSS.escape(search.thread)}"]`)
    const settle = () => (selected === null ? (element.scrollTop = element.scrollHeight) : selected.scrollIntoView({ block: 'center' }))
    settle()
    const watcher = new ResizeObserver(settle)
    for (const child of element.children) watcher.observe(child)
    const stop = window.setTimeout(() => watcher.disconnect(), 1500)
    element.addEventListener('wheel', () => watcher.disconnect(), { once: true })
    element.addEventListener('touchstart', () => watcher.disconnect(), { once: true })
    return () => {
      window.clearTimeout(stop)
      watcher.disconnect()
    }
  }, [place, listing.isPending])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable=true], [role=dialog], [role=menu]') !== null || event.metaKey || event.ctrlKey || event.altKey) return
      const index = stream.findIndex((each) => each.message.id === search.thread)
      const step = event.key === 'j' || event.key === 'ArrowDown' ? 1 : event.key === 'k' || event.key === 'ArrowUp' ? -1 : 0
      if (event.key === 'Escape' && search.thread !== undefined) {
        event.preventDefault()
        open(undefined)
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
  const pickedItems = (inbox.data?.items ?? []).filter((item) => picked.includes(`inbox:${item.id}`))
  const reports = pickedItems.filter((item) => item.kind === 'report')
  const bulk = useMutation({
    mutationFn: (does: 'read' | 'done') =>
      Promise.all(
        (does === 'read' ? pickedItems : reports).map((item) =>
          does === 'read'
            ? read(api.inbox.items[':id'].read.$post({ param: { id: item.id }, json: { seen: revisionOf(item) } }))
            : read(api.inbox.items[':id'].answer.$post({ param: { id: item.id }, json: { seen: revisionOf(item), given: { kind: 'acknowledge' } } })),
        ),
      ),
    onSettled: () => {
      setPicked([])
      void queryClient.invalidateQueries({ queryKey: ['inbox'] })
      void queryClient.invalidateQueries({ queryKey: ['board'] })
    },
  })
  const pickable = shown.filter((each) => inboxIdOf(each.message.id) !== undefined).map((each) => each.message.id)
  const onlyChannel = rules.length === 1 && rules[0]?.channels.length === 1 ? rules[0].channels[0] : undefined
  const inboxId = search.thread === undefined ? undefined : inboxIdOf(search.thread)
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null)
  const openThread = listing.threads.find((each) => each.message.id === search.thread)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header
        className={search.thread !== undefined ? 'max-lg:hidden' : undefined}
        actions={
          <div className="flex items-center gap-1.5">
            <label className="flex w-36 items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 focus-within:w-56 focus-within:border-accent/60 max-sm:w-24 max-sm:focus-within:w-40 motion-safe:transition-[width]">
              <Search className="size-3.5 shrink-0 text-faint" />
              <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search" aria-label="Search these threads" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint" />
              {typed !== '' && (
                <button type="button" aria-label="Clear the search" onClick={() => setTyped('')} className="text-faint hover:text-fg">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            <button type="button" onClick={() => setEditing(isFolded)} title={ruleText} aria-pressed={!isFolded} className={cn('flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] hover:bg-hover hover:text-fg', isFolded ? 'text-muted' : 'bg-hover text-fg')}>
              <ListFilter className="size-3.5" />
              <span className="max-sm:hidden">Filter</span>
            </button>
            <SaveFilter filters={filters.data ?? []} saved={saved} rules={rules} isNew={isNew} onSaved={(id) => (setEditing(false), void navigate({ search: { ...(id === undefined ? {} : { filter: id }) } }))} />
          </div>
        }
      >
        <h1 className="truncate font-semibold">{saved?.name ?? (isBareChannel ? `#${onlyChannel}` : 'New view')}</h1>
        {shown.length > 0 && <span className="text-xs text-faint tabular-nums">{shown.length}</span>}
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          {!isFolded && (
            <div className="flex shrink-0 flex-col gap-1.5 border-b border-line px-3 py-2">
              {rules.map((rule, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  {index > 0 && <span className="text-[11px] font-medium text-faint uppercase">or</span>}
                  <RuleRow rule={rule} known={known} onChange={(changed) => setRules(rules.map((each, at) => (at === index ? changed : each)))} onRemove={rules.length > 1 ? () => setRules(rules.filter((_, at) => at !== index)) : undefined} />
                </div>
              ))}
              <button type="button" onClick={() => setRules([...rules, { channels: [], labels: [] }])} className="w-fit text-[11px] text-faint hover:text-fg">
                + Or
              </button>
            </div>
          )}
          {picked.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 border-b border-line bg-panel px-4 py-1.5 text-[13px]">
              <span className="flex-1 text-muted">{picked.length} selected</span>
              {reports.length > 0 && (
                <button type="button" disabled={bulk.isPending} onClick={() => bulk.mutate('done')} title="Close the reports among them" className="press rounded-md border border-line px-2.5 py-1 hover:bg-hover disabled:opacity-40">
                  Done
                </button>
              )}
              <button type="button" disabled={bulk.isPending} onClick={() => bulk.mutate('read')} className="press rounded-md border border-line px-2.5 py-1 hover:bg-hover disabled:opacity-40">
                Mark read
              </button>
              <button type="button" onClick={() => setPicked(pickable)} className="rounded-md px-2.5 py-1 text-muted hover:bg-hover hover:text-fg">
                All
              </button>
              <button type="button" aria-label="Clear the selection" onClick={() => setPicked([])} className="rounded-md p-1 text-faint hover:bg-hover hover:text-fg">
                <X className="size-3.5" />
              </button>
            </div>
          )}
          {bulk.isError && <p className="px-4 py-2 text-[13px] text-danger">{bulk.error.message}</p>}
          <div ref={streamRef} className="min-h-0 flex-1 overflow-y-auto py-2">
            {listing.isPending && listing.threads.length === 0 && <p className="px-4 py-3 text-faint">Reading the Board…</p>}
            {listing.error !== null && <p className="px-4 py-3 text-danger">{listing.error.message}</p>}
            {days.map(({ day, threads }) => (
              <section key={day} className="relative">
                <div className="flex items-center gap-3 px-5 py-1.5" aria-hidden>
                  <span className="h-px flex-1 bg-line" />
                  <span className="h-px flex-1 bg-line" />
                </div>
                <span className="pointer-events-none sticky top-2 z-10 -mt-[30px] mb-1.5 flex justify-center">
                  <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-xs font-medium text-muted shadow-sm">{day}</span>
                </span>
                {threads.map((each) => (
                  <StreamMessage
                    key={each.message.id}
                    showChannel={onlyChannel === undefined}
                    each={each}
                    isSelected={each.message.id === search.thread}
                    onOpen={() => open(each.message.id)}
                    pick={
                      inboxIdOf(each.message.id) === undefined
                        ? undefined
                        : { isPicked: picked.includes(each.message.id), isPicking: picked.length > 0, toggle: () => setPicked((before) => (before.includes(each.message.id) ? before.filter((id) => id !== each.message.id) : [...before, each.message.id])) }
                    }
                  />
                ))}
              </section>
            ))}
            {!listing.isPending && listing.error === null && shown.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-faint">No thread matches this filter.</p>}
          </div>
          {onlyChannel !== undefined && !onlyChannel.includes(':') && <ChannelComposer channel={onlyChannel} onPosted={(id) => open(id)} />}
        </div>
        {search.thread !== undefined && (
          <div className="flex min-h-0 w-full min-w-0 flex-col border-line lg:w-[min(640px,50%)] lg:shrink-0 lg:border-l">
            <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3 pt-[env(safe-area-inset-top)] lg:px-4">
              <button type="button" onClick={() => open(undefined)} aria-label="Back to the threads" className="-ml-1 rounded-md p-1 text-muted hover:bg-hover hover:text-fg lg:hidden">
                <ArrowLeft className="size-4" />
              </button>
              <span className="shrink-0 text-[13px] font-semibold">{inboxId !== undefined ? 'Inbox item' : 'Thread'}</span>
              <span className="min-w-0 flex-1 truncate text-[13px] text-faint">{openThread === undefined ? '' : inboxId !== undefined ? titleOf(openThread.message.text) : `#${openThread.message.channel} · ${titleOf(openThread.message.text)}`}</span>
              <span ref={setActionsSlot} className="flex items-center" />
              <button type="button" onClick={() => open(undefined)} aria-label="Close the thread" title="Close (Esc)" className="rounded-md p-1 text-faint hover:bg-hover hover:text-fg max-lg:hidden">
                <X className="size-4" />
              </button>
            </div>
            {inboxId !== undefined ? (
              <InboxThread key={search.thread} id={inboxId} actionsSlot={actionsSlot} onOpen={(id) => open(`inbox:${id}`)} onNext={next} />
            ) : (
              <ThreadPane key={search.thread} id={search.thread} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
