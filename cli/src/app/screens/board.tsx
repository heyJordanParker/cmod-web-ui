import * as Dialog from '@radix-ui/react-dialog'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Ban, Check, ChevronDown, Circle, CircleDashed, CircleDot, CircleSlash, Ellipsis, Hand, Loader2, Pencil, Plus, SmilePlus, SquarePen, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { BoardMessage, Task } from '../../shared/board.js'
import { Markdown } from '../components/markdown.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { boardRoute } from '../router.js'

const menuItem = 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-hover'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['board'] })

const titleOf = (text: string) => text.split('\n').find((line) => line.trim() !== '')?.replace(/^#+\s*/, '') ?? ''

const bodyOf = (text: string) => {
  const lines = text.split('\n')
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
  const shown = name === 'owner' || name === 'wake' ? value.slice(0, 8) : name === 'due' && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : value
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

type Listing = 'waiting' | 'open' | { readonly channel: string }

function ThreadRow({ message, replies, last, isSelected, onOpen, showChannel }: { readonly message: BoardMessage; readonly replies?: number | undefined; readonly last?: BoardMessage | null | undefined; readonly isSelected: boolean; readonly onOpen: () => void; readonly showChannel: boolean }) {
  const waiting = isWaitingOnYou(message.task)
  const { stage, due } = message.labels
  return (
    <button type="button" data-thread={message.id} onClick={onOpen} className={cn('flex w-full flex-col gap-1 border-b border-line px-4 py-2.5 text-left transition-colors hover:bg-hover', isSelected && 'bg-hover')}>
      <span className="flex items-center gap-2">
        <StateIcon task={message.task} />
        <span className={cn('min-w-0 flex-1 truncate', isDone(message.task) ? 'text-muted' : 'text-fg')}>{titleOf(message.text) || '(no text)'}</span>
        <span className="shrink-0 text-xs text-faint tabular-nums">{ago(last?.createdAt ?? message.createdAt)}</span>
      </span>
      {waiting && message.task?.blocked != null && <span className="line-clamp-2 pl-5.5 text-[13px] text-needs">{message.task.blocked.reason}</span>}
      <span className="flex flex-wrap items-center gap-1.5 pl-5.5 text-xs text-faint">
        {showChannel && <span className="text-muted">{message.channel}</span>}
        <span>{message.author.name}</span>
        {stage !== undefined && <LabelChip name="stage" value={stage} />}
        {due !== undefined && <LabelChip name="due" value={due} />}
        {replies !== undefined && replies > 0 && <span>{replies} {replies === 1 ? 'reply' : 'replies'}</span>}
      </span>
    </button>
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
  const labels = Object.entries(message.labels)
  return (
    <div className="group/message flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-[13px]">
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase', message.author.kind === 'person' ? 'bg-accent text-accent-fg' : 'bg-raised text-muted')}>{message.author.name.slice(0, 1)}</span>
        <span className="font-medium text-fg">{message.author.name}</span>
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
        {message.attachments.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {message.attachments.map((attachment) => (
              <span key={attachment.id} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">
                {attachment.name}
              </span>
            ))}
          </div>
        )}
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

function NewThread({ channel, onPosted }: { readonly channel: string; readonly onPosted: (id: string) => void }) {
  const [text, setText] = useState<string | null>(null)
  const post = useMutation({
    mutationFn: (words: string) => read(api.board.threads.$post({ json: { channel, text: words } })),
    onSuccess: (message) => {
      setText(null)
      onPosted(message.id)
    },
    onSettled: refresh,
  })
  return (
    <Dialog.Root open={text !== null} onOpenChange={(open) => setText(open ? '' : null)}>
      <Dialog.Trigger className="flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-[13px] text-muted hover:bg-hover hover:text-fg">
        <SquarePen className="size-3.5" /> New thread
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed top-[15%] left-1/2 z-50 flex w-[min(640px,94vw)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-line bg-panel p-5">
          <Dialog.Title className="font-semibold">New thread in {channel}</Dialog.Title>
          <Dialog.Description className="text-[13px] text-muted">The first line is its title.</Dialog.Description>
          <textarea autoFocus value={text ?? ''} onChange={(event) => setText(event.target.value)} rows={8} className="resize-y rounded-lg border border-input bg-bg p-2.5 text-[14px] outline-none focus:border-accent/60" />
          {post.isError && <p className="text-[13px] text-danger">{post.error.message}</p>}
          <div className="flex justify-end gap-2">
            <Dialog.Close className="rounded-md border border-line px-3 py-1.5 hover:bg-hover">Discard</Dialog.Close>
            <button type="button" disabled={(text ?? '').trim() === '' || post.isPending} onClick={() => post.mutate(text ?? '')} className="rounded-md bg-accent px-3 py-1.5 font-medium text-accent-fg disabled:opacity-40">
              Post
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function BoardScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const channels = useQuery(queries.channels())
  const listing: Listing = search.channel !== undefined ? { channel: search.channel } : search.state === 'open' ? 'open' : 'waiting'
  const tasks = useQuery({ ...queries.tasks(listing === 'waiting' ? { state: 'blocked' } : {}), enabled: typeof listing === 'string' })
  const threads = useQuery({ ...queries.threads(search.channel, []), enabled: search.channel !== undefined })
  const showAll = search.state === 'all'
  const rows =
    typeof listing === 'string'
      ? (tasks.data?.tasks ?? []).filter((task) => (listing === 'waiting' ? isWaitingOnYou(task.task) : true)).map((message) => ({ message, replies: undefined, last: undefined }))
      : (threads.data?.threads ?? []).filter((each) => showAll || !isDone(each.message.task)).toReversed()
  const waitingCount = (channels.data ?? []).reduce((sum, each) => sum + each.waiting, 0)
  const open = (thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) })
  const pick = (next: Listing) => void navigate({ search: next === 'waiting' ? {} : next === 'open' ? { state: 'open' } : { channel: next.channel } })
  const isLoading = typeof listing === 'string' ? tasks.isPending : threads.isPending
  const error = typeof listing === 'string' ? tasks.error : threads.error
  const listingName = listing === 'waiting' ? 'Waiting on you' : listing === 'open' ? 'Every open task' : listing.channel
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header actions={search.channel !== undefined ? <NewThread channel={search.channel} onPosted={(id) => open(id)} /> : undefined}>
        <h1 className="font-semibold">Board</h1>
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0', search.thread !== undefined && 'max-lg:hidden')}>
          <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
            <Menu.Root>
              <Menu.Trigger className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium hover:bg-hover">
                {listing === 'waiting' && <Hand className="size-3.5 text-needs" />}
                <span className="truncate">{listingName}</span>
                <ChevronDown className="size-3.5 shrink-0 text-muted" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content align="start" sideOffset={6} className="z-50 max-h-[70vh] min-w-64 overflow-y-auto rounded-xl border border-line bg-panel p-1 shadow-xl">
                  <Menu.Item className={menuItem} onSelect={() => pick('waiting')}>
                    <Hand className="size-4 text-needs" /> <span className="flex-1">Waiting on you</span> <span className="text-xs text-faint">{waitingCount}</span>
                  </Menu.Item>
                  <Menu.Item className={menuItem} onSelect={() => pick('open')}>
                    <CircleDot className="size-4 text-muted" /> Every open task
                  </Menu.Item>
                  <Menu.Separator className="my-1 h-px bg-line" />
                  <Menu.Label className="px-2.5 py-1 text-xs text-faint">Channels</Menu.Label>
                  {(channels.data ?? []).map((each) => (
                    <Menu.Item key={each.channel} className={menuItem} onSelect={() => pick({ channel: each.channel })}>
                      <span className="flex-1 truncate">{each.channel}</span>
                      {each.waiting > 0 && <span className="text-xs text-needs">{each.waiting}</span>}
                      <span className="text-xs text-faint">{each.open}</span>
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
            {search.channel !== undefined && (
              <div className="ml-auto flex gap-0.5 text-[13px]">
                {(['open', 'all'] as const).map((each) => (
                  <button key={each} type="button" onClick={() => void navigate({ search: (before) => ({ ...before, state: each === 'all' ? 'all' : undefined }) })} className={cn('rounded-md px-2 py-0.5', (each === 'all') === showAll ? 'bg-hover text-fg' : 'text-muted hover:text-fg')}>
                    {each === 'open' ? 'Open' : 'All'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading && <p className="px-4 py-3 text-faint">Reading the Board…</p>}
            {error !== null && <p className="px-4 py-3 text-danger">{error.message}</p>}
            {rows.map(({ message, replies, last }) => (
              <ThreadRow key={message.id} message={message} replies={replies} last={last} isSelected={message.id === search.thread} onOpen={() => open(message.id)} showChannel={search.channel === undefined} />
            ))}
            {!isLoading && error === null && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-faint">{listing === 'waiting' ? 'Nothing waits on you.' : 'No open threads here.'}</p>}
          </div>
        </div>
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread === undefined && 'max-lg:hidden')}>
          {search.thread !== undefined ? <ThreadPane key={search.thread} id={search.thread} onBack={() => open(undefined)} /> : <div className="flex flex-1 items-center justify-center text-[13px] text-faint">Pick a thread to read it.</div>}
        </div>
      </div>
    </div>
  )
}
