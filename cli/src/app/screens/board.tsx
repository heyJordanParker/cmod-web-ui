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
import { ago } from '../lib/time.js'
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
  const shown = name === 'owner' || name === 'wake' ? value.slice(0, 8) : (name === 'due' || name === 'snoozed' || name === 'removed') && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : value
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-line bg-panel px-1.5 py-0.5 text-[11px] text-muted">
      <span className="text-faint">{name}</span>
      <span className="truncate text-fg">{shown}</span>
      {onRemove !== undefined && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="text-faint hover:text-danger">
          <X className="size-3" />
        </button>
      )}
    </span>
  )
}

const sessionId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/

function useAuthor(message: BoardMessage): string {
  const sessions = useQuery(queries.sessions())
  const { name } = message.author
  if (!sessionId.test(name)) return name
  return sessions.data?.find((session) => session.id === name)?.title || name.slice(0, 8)
}

const shownLabel = (name: string, value: string) => name !== 'unread' && !name.includes('.') && value.length <= 32 && !sessionId.test(value)

function StreamMessage({ each, isSelected, onOpen, pick, showChannel }: { readonly each: Listed; readonly isSelected: boolean; readonly onOpen: () => void; readonly showChannel: boolean; readonly pick?: { readonly isPicked: boolean; readonly isPicking: boolean; readonly toggle: () => void } | undefined }) {
  const { message, replies, last } = each
  const [isWhole, setWhole] = useState(false)
  const waiting = isWaitingOnYou(message.task)
  const labels = Object.entries(message.labels).filter(([name, value]) => shownLabel(name, value))
  const author = useAuthor(message)
  const isUnread = message.labels['unread'] !== undefined
  const body = bodyOf(message.text)
  return (
    <div
      role="button"
      tabIndex={-1}
      data-thread={message.id}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a, button, input, summary') === null) onOpen()
      }}
      className={cn('group relative flex cursor-pointer gap-3 px-5 py-3 transition-colors [contain-intrinsic-size:auto_180px] [content-visibility:auto] hover:bg-hover/50', isSelected && 'bg-hover/80 hover:bg-hover/80')}
    >
      <span className="relative mt-0.5 shrink-0">
        <span className={cn('flex size-8 items-center justify-center rounded-lg text-[13px] font-semibold uppercase', message.author.kind === 'person' ? 'bg-accent text-accent-fg' : 'bg-raised text-muted', pick !== undefined && (pick.isPicking ? 'invisible' : 'group-hover:invisible'))}>{author.slice(0, 1)}</span>
        {pick !== undefined && (
          <input type="checkbox" aria-label="Select" checked={pick.isPicked} onChange={pick.toggle} className={cn('absolute inset-0 m-auto size-4 cursor-pointer accent-accent', !pick.isPicking && 'opacity-0 group-hover:opacity-100')} />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline gap-2 text-[13px]">
          <span className="truncate font-semibold text-fg">{author}</span>
          {showChannel && <span className="truncate text-faint">#{message.channel}</span>}
          <span className="shrink-0 text-xs text-faint tabular-nums" title={message.createdAt}>
            {ago(message.createdAt)}
          </span>
          {isUnread && <span className="size-2 shrink-0 self-center rounded-full bg-accent" aria-label="Unread" />}
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-1">
            <StateIcon task={message.task} />
          </span>
          <span className={cn('min-w-0 text-[15px] leading-snug font-semibold', isDone(message.task) ? 'text-muted' : 'text-fg')}>{titleOf(message.text) || '(no text)'}</span>
        </div>
        {waiting && message.task?.blocked != null && <p className="text-[14px] text-needs">{message.task.blocked.reason}</p>}
        {body !== '' && (
          <div className={cn('relative text-[14px] text-fg/90', !isWhole && 'max-h-36 overflow-hidden')}>
            <Markdown text={body} />
            {!isWhole && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-bg to-transparent group-hover:from-[color-mix(in_oklab,var(--color-bg),var(--color-hover)_50%)]" />}
          </div>
        )}
        {body.length > 400 && (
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
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase', message.author.kind === 'person' ? 'bg-accent text-accent-fg' : 'bg-raised text-muted')}>{author.slice(0, 1)}</span>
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

function ThreadPane({ id, onBack }: { readonly id: string; readonly onBack: () => void }) {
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
  if (thread.isPending) return <div className="flex flex-1 items-center justify-center text-faint">Reading the thread…</div>
  if (thread.isError) return <div className="flex flex-1 items-center justify-center px-6 text-danger">{thread.error.message}</div>
  const { message, replies } = thread.data
  const task = message.task
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-5 md:px-8 md:py-8">
          <button type="button" onClick={onBack} className="flex items-center gap-1.5 self-start text-[13px] text-muted hover:text-fg lg:hidden">
            <ArrowLeft className="size-4" /> Threads
          </button>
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
            <div className={cn('rounded-lg border px-3 py-2', isWaitingOnYou(task) ? 'border-needs/40 bg-needs/5' : 'border-line bg-panel')}>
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
            <span className="text-xs text-faint">{reply.isError ? <span className="text-danger">{reply.error.message}</span> : 'Each post wakes the session on the thread’s wake label. ⌘↵ sends'}</span>
            <button type="submit" disabled={text.trim() === '' || reply.isPending} className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg disabled:opacity-40">
              {reply.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Reply
            </button>
          </div>
        </div>
      </form>
      <Dialog.Root open={canceling !== null} onOpenChange={(open) => !open && setCanceling(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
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
          <button type="submit" disabled={text.trim() === '' || post.isPending} className="rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg disabled:opacity-40">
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

function SaveFilter({ filters, saved, rules, onSaved }: { readonly filters: readonly Filter[]; readonly saved: Filter | undefined; readonly rules: readonly Rule[]; readonly onSaved: (id: string | undefined) => void }) {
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
        <button type="button" onClick={() => save.mutate(filters.map((each) => (each.id === saved.id ? { ...each, rules: [...rules] } : each)), { onSuccess: () => onSaved(saved.id) })} className="rounded-md bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-fg">
          Save
        </button>
      )}
      <Menu.Root>
        <Menu.Trigger aria-label="Filter actions" className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
          <Ellipsis className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={6} className="z-50 min-w-48 rounded-xl border border-line bg-panel p-1 shadow-xl">
            <Menu.Item className={menuItem} onSelect={() => setNaming({ name: '', isRename: false })}>
              <Bookmark className="size-4 text-muted" /> Save as a new filter
            </Menu.Item>
            {saved !== undefined && (
              <>
                <Menu.Item className={menuItem} onSelect={() => setNaming({ name: saved.name, isRename: true })}>
                  <Pencil className="size-4 text-muted" /> Rename
                </Menu.Item>
                <Menu.Item className={menuItem} onSelect={() => save.mutate(filters.filter((each) => each.id !== saved.id), { onSuccess: () => onSaved(undefined) })}>
                  <X className="size-4 text-muted" /> Delete this filter
                </Menu.Item>
              </>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      <Dialog.Root open={naming !== null} onOpenChange={(open) => !open && setNaming(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content className="fixed top-1/3 left-1/2 z-50 flex w-[min(400px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-line bg-panel p-5">
            <Dialog.Title className="font-semibold">{naming?.isRename === true ? 'Rename the filter' : 'Save the filter'}</Dialog.Title>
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
                <button type="submit" disabled={(naming?.name ?? '').trim() === '' || save.isPending} className="rounded-md bg-accent px-3 py-1.5 font-medium text-accent-fg disabled:opacity-40">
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
  const streamRef = useRef<HTMLDivElement>(null)
  const isFolded = saved !== undefined && search.rules === undefined && !isEditing
  const known = (channels.data ?? []).map((each) => each.channel)
  const setRules = (next: readonly Rule[]) => void navigate({ search: (before) => ({ ...before, rules: saved !== undefined && sameRules(saved.rules, next) ? undefined : [...next] }) })
  const open = (thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) })
  const next = () => {
    const index = stream.findIndex((each) => each.message.id === search.thread)
    open(stream.find((each, at) => each.message.id !== search.thread && at > index)?.message.id ?? stream.findLast((each) => each.message.id !== search.thread)?.message.id)
  }
  const place = JSON.stringify([search.filter, search.rules, typed])
  useEffect(() => {
    const element = streamRef.current
    if (element !== null && !listing.isPending) element.scrollTop = element.scrollHeight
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
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="truncate font-semibold">{saved?.name ?? (onlyChannel !== undefined && search.rules?.[0]?.labels.length === 0 ? `#${onlyChannel}` : 'Board')}</h1>
        {shown.length > 0 && <span className="text-xs text-faint tabular-nums">{shown.length}</span>}
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          <div className="flex shrink-0 flex-col gap-1.5 border-b border-line px-3 py-2">
            {isFolded ? (
              <button type="button" onClick={() => setEditing(true)} title="Edit the filter" className="group flex items-center gap-2 text-left">
                <ListFilter className="size-3.5 shrink-0 text-faint" />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted group-hover:text-fg">
                  {rules.map((rule) => [rule.channels.length === 0 ? 'every channel' : rule.channels.join(', '), ...rule.labels].join(' · ')).join('  or  ')}
                </span>
                <Pencil className="size-3.5 shrink-0 text-faint group-hover:text-fg" />
              </button>
            ) : (
              <>
                {rules.map((rule, index) => (
                  <div key={index} className="flex flex-col gap-1.5">
                    {index > 0 && <span className="text-[11px] font-medium text-faint uppercase">or</span>}
                    <RuleRow rule={rule} known={known} onChange={(changed) => setRules(rules.map((each, at) => (at === index ? changed : each)))} onRemove={rules.length > 1 ? () => setRules(rules.filter((_, at) => at !== index)) : undefined} />
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setRules([...rules, { channels: [], labels: [] }])} className="text-[11px] text-faint hover:text-fg">
                    + Or
                  </button>
                  <span className="ml-auto">
                    <SaveFilter filters={filters.data ?? []} saved={saved} rules={rules} onSaved={(id) => (setEditing(false), void navigate({ search: { ...(id === undefined ? {} : { filter: id }) } }))} />
                  </span>
                </div>
              </>
            )}
            <label className="flex items-center gap-2 rounded-md border border-line bg-panel px-2 py-1 focus-within:border-accent/60">
              <Search className="size-3.5 shrink-0 text-faint" />
              <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search these threads" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint" />
              {typed !== '' && (
                <button type="button" aria-label="Clear the search" onClick={() => setTyped('')} className="text-faint hover:text-fg">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
          </div>
          {picked.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 border-b border-line bg-panel px-4 py-1.5 text-[13px]">
              <span className="flex-1 text-muted">{picked.length} selected</span>
              {reports.length > 0 && (
                <button type="button" disabled={bulk.isPending} onClick={() => bulk.mutate('done')} title="Close the reports among them" className="rounded-md border border-line px-2.5 py-1 hover:bg-hover disabled:opacity-40">
                  Done
                </button>
              )}
              <button type="button" disabled={bulk.isPending} onClick={() => bulk.mutate('read')} className="rounded-md border border-line px-2.5 py-1 hover:bg-hover disabled:opacity-40">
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
            {listing.isPending && <p className="px-4 py-3 text-faint">Reading the Board…</p>}
            {listing.error !== null && <p className="px-4 py-3 text-danger">{listing.error.message}</p>}
            {stream.map((each) => (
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
            {!listing.isPending && listing.error === null && shown.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-faint">No thread matches this filter.</p>}
          </div>
          {onlyChannel !== undefined && !onlyChannel.includes(':') && <ChannelComposer channel={onlyChannel} onPosted={(id) => open(id)} />}
        </div>
        {search.thread !== undefined && (
          <div className="flex min-h-0 w-full min-w-0 flex-col border-line lg:w-[min(640px,50%)] lg:shrink-0 lg:border-l">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-4 max-lg:hidden">
              <span className="text-[13px] font-semibold">{inboxId !== undefined ? 'Inbox item' : 'Thread'}</span>
              <button type="button" onClick={() => open(undefined)} aria-label="Close the thread" title="Close (Esc)" className="ml-auto rounded-md p-1 text-faint hover:bg-hover hover:text-fg">
                <X className="size-4" />
              </button>
            </div>
            {inboxId !== undefined ? (
              <InboxThread key={search.thread} id={inboxId} onOpen={(id) => open(`inbox:${id}`)} onNext={next} onBack={() => open(undefined)} />
            ) : (
              <ThreadPane key={search.thread} id={search.thread} onBack={() => open(undefined)} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
