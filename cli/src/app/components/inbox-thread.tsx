import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlarmClock, ArrowLeft, CircleDot, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Given, Item, Listed, Note, Person } from '../../shared/inbox.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { actionsOf, deliveriesOf, noteOn, personOf, revisionOf, type Action } from '../lib/inbox.js'
import { queries, queryClient } from '../lib/query.js'
import { ItemBody, type NoteActions } from './inbox-item.js'

export const inboxIdOf = (thread: string) => (thread.startsWith('inbox:') ? thread.slice('inbox:'.length) : undefined)

const setPerson = (id: string, person: Person) => queryClient.setQueryData(queries.inbox().queryKey, (listed) => (listed === undefined ? listed : ({ ...listed, person: { ...listed.person, [id]: person } } as typeof listed)))

function useNotes(item: Item | undefined): NoteActions {
  const writers = useRef(new Map<string, { running: Promise<void> | null; latest: string | undefined }>())
  const itemRef = useRef(item)
  itemRef.current = item
  return useMemo(
    () => ({
      keep: (path, words) => {
        const id = itemRef.current?.id
        if (id === undefined) return
        const key = `${id}:${path}`
        const writer = writers.current.get(key) ?? { running: null, latest: undefined }
        writers.current.set(key, writer)
        writer.latest = words
        writer.running ??= (async () => {
          while (writer.latest !== undefined) {
            const text = writer.latest
            writer.latest = undefined
            const whole = itemRef.current
            const listed = queryClient.getQueryData(queries.inbox().queryKey)
            if (whole === undefined || listed === undefined) return
            const base = noteOn(whole, personOf(listed, whole), path)?.version ?? 0
            const { person } = await read(api.inbox.items[':id'].note.$put({ param: { id }, json: { path, revision: revisionOf(whole), words: text, base } }))
            setPerson(id, person)
          }
        })()
          .catch((error: unknown) => window.alert(error instanceof Error ? error.message : String(error)))
          .finally(() => (writer.running = null))
      },
      drop: (note: Note) => {
        const id = itemRef.current?.id
        if (id === undefined) return
        void read(api.inbox.items[':id'].note.drop.$post({ param: { id }, json: { path: note.path, revision: note.revision, ...(note.kept === undefined ? {} : { kept: note.kept.from }) } })).then(({ person }) => setPerson(id, person))
      },
    }),
    [],
  )
}

const menuItem = 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-hover'

const later: readonly (readonly [string, (now: Date) => Date])[] = [
  ['For 3 hours', (now) => new Date(now.getTime() + 3 * 3_600_000)],
  ['Until tomorrow', (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9)],
  ['For a week', (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 9)],
]

type Change = 'unread' | 'remove' | { readonly until: string | null }

function RoomActions({ item, person, onChange }: { readonly item: Item; readonly person: Person; readonly onChange: (change: Change) => void }) {
  const isSnoozed = person.snoozedUntil !== undefined && Date.parse(person.snoozedUntil) > Date.now()
  const latest = useRef(onChange)
  latest.current = onChange
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.metaKey || event.ctrlKey || event.altKey || target.closest('input, textarea, select, [contenteditable=true], [role=dialog], [role=menu]') !== null) return
      const change: Change | undefined = event.key === 'ArrowLeft' ? 'unread' : event.key === 'Delete' ? 'remove' : undefined
      if (change === undefined) return
      event.preventDefault()
      latest.current(change)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item.id])
  return (
    <span className="ml-auto flex items-center gap-1">
      {isSnoozed && <span className="mr-1 text-xs text-faint">Back {new Date(person.snoozedUntil ?? '').toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span>}
      <button type="button" title="Keep unread, and go on (←)" aria-label="Keep unread" onClick={() => onChange('unread')} className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
        <CircleDot className="size-4" />
      </button>
      <Menu.Root>
        <Menu.Trigger title="Hide it for a while, and go on" aria-label="Snooze" className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
          <AlarmClock className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={6} className="z-50 min-w-44 rounded-xl border border-line bg-panel p-1 shadow-xl">
            <Menu.Label className="px-2.5 py-1 text-xs text-faint">Snooze</Menu.Label>
            {later.map(([name, when]) => (
              <Menu.Item key={name} className={menuItem} onSelect={() => onChange({ until: when(new Date()).toISOString() })}>
                {name}
              </Menu.Item>
            ))}
            {isSnoozed && (
              <Menu.Item className={menuItem} onSelect={() => onChange({ until: null })}>
                End snooze
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      <button type="button" title="Take it out of your inbox, and go on (Delete)" aria-label="Remove" onClick={() => onChange('remove')} className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-danger">
        <Trash2 className="size-4" />
      </button>
    </span>
  )
}

function Composer({ item, person, notes, onAnswered }: { readonly item: Item; readonly person: Person; readonly notes: NoteActions; readonly onAnswered: () => void }) {
  const [words, setWords] = useState('')
  const [comment, setComment] = useState<string | null>(null)
  const actions = actionsOf(item, person)
  const answer = useMutation({
    mutationFn: (given: Given) => read(api.inbox.items[':id'].answer.$post({ param: { id: item.id }, json: { seen: revisionOf(item), given } })),
    onSuccess: ({ person: answered, isUnheard }) => {
      setPerson(item.id, answered)
      if (isUnheard === true) window.alert('No running session follows this item, so the answer reaches its agent when its session resumes.')
      onAnswered()
    },
  })
  const whole = noteOn(item, person, '')
  const press = (action: Action) => {
    if (action.does === 'answer') return document.querySelector<HTMLTextAreaElement>('#inbox-answer')?.focus()
    if (action.does === 'comment') return setComment(whole?.words ?? '')
    answer.mutate(action.does)
  }
  const isOpen = actions.length > 0
  const keyed: readonly Action[] = isOpen && whole === undefined ? [...actions, { id: 'comment', label: 'Comment', hotkey: 'm', isPrimary: false, does: 'comment' }] : actions
  const latest = useRef({ actions: keyed, press })
  latest.current = { actions: keyed, press }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.metaKey || event.ctrlKey || event.altKey || target.closest('input, textarea, select, [contenteditable=true], [role=dialog]') !== null) return
      const action = latest.current.actions.find((each) => each.hotkey === event.key)
      if (action === undefined) return
      event.preventDefault()
      latest.current.press(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  if (!isOpen) return null
  return (
    <div className="shrink-0 border-t border-line bg-bg px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-2">
        {isOpen && item.kind === 'question' && (
          <form
            className="flex flex-col gap-2 rounded-xl border border-input bg-panel p-2 focus-within:border-accent/60"
            onSubmit={(event) => {
              event.preventDefault()
              if (words.trim() !== '') answer.mutate({ kind: 'answer', words })
            }}
          >
            <textarea
              id="inbox-answer"
              value={words}
              onChange={(event) => setWords(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit()
              }}
              rows={2}
              placeholder="Your words"
              className="field-sizing-content max-h-60 min-h-12 resize-none bg-transparent px-1.5 text-[14px] outline-none placeholder:text-faint"
            />
            <div className="flex items-center justify-end gap-2">
              <span className="text-xs text-faint">⌘↵ sends</span>
              <button type="submit" disabled={words.trim() === '' || answer.isPending} className="rounded-md bg-accent px-3 py-1 text-[13px] font-medium text-accent-fg disabled:opacity-40">
                Send
              </button>
            </div>
          </form>
        )}
        {isOpen && comment !== null && (
          <textarea
            autoFocus
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            onBlur={() => {
              if (comment !== (whole?.words ?? '')) notes.keep('', comment)
              setComment(null)
            }}
            rows={2}
            placeholder="A comment on the whole item. Empty drops it."
            className="field-sizing-content max-h-60 min-h-12 resize-none rounded-xl border border-warning/40 bg-warning/5 p-2.5 text-[14px] outline-none placeholder:text-faint"
          />
        )}
        {isOpen && comment === null && whole !== undefined && (
          <button type="button" onClick={() => setComment(whole.words)} className="rounded-lg border border-warning/40 bg-warning/5 px-2.5 py-1.5 text-left text-[14px]">
            <span className="mr-1.5 text-xs text-warning">Comment</span>
            {whole.words}
          </button>
        )}
        {answer.isError && <p className="text-[13px] text-danger">{answer.error.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {actions
            .filter((action) => action.does !== 'answer')
            .map((action) => (
              <button
                key={action.id}
                type="button"
                disabled={answer.isPending}
                onClick={() => press(action)}
                className={cn('flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-medium disabled:opacity-40', action.isPrimary ? 'bg-accent text-accent-fg hover:bg-accent/90' : 'border border-line text-fg hover:bg-hover')}
              >
                {action.label}
                {action.hotkey !== undefined && <kbd className={cn('font-sans text-[11px]', action.isPrimary ? 'text-accent-fg/70' : 'text-faint')}>{action.hotkey}</kbd>}
              </button>
            ))}
          {isOpen && comment === null && whole === undefined && (
            <button type="button" onClick={() => setComment('')} className="flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-[13px] hover:bg-hover">
              Comment <kbd className="font-sans text-[11px] text-faint">m</kbd>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function ItemPane({ id, listed, onOpen, onNext, onBack }: { readonly id: string; readonly listed: Listed; readonly onOpen: (id: string) => void; readonly onNext: () => void; readonly onBack: () => void }) {
  const item = useQuery(queries.inboxItem(id))
  const outbox = useQuery(queries.outbox())
  const deliveries = useMemo(() => deliveriesOf(listed.items), [listed.items])
  const notes = useNotes(item.data)
  const summary = listed.items.find((each) => each.id === id)
  const revision = summary === undefined ? undefined : revisionOf(summary)
  const isKept = useRef(false)
  useEffect(() => {
    if (item.data !== undefined && revision !== undefined && revision !== revisionOf(item.data)) void item.refetch()
  }, [revision, item])
  useEffect(() => {
    if (summary === undefined) return
    const seen = revisionOf(summary)
    return () => {
      const person = personOf(queryClient.getQueryData(queries.inbox().queryKey) ?? listed, summary)
      if (!isKept.current && person.lastRead < seen) void read(api.inbox.items[':id'].read.$post({ param: { id }, json: { seen } })).then(({ person: marked }) => setPerson(id, marked))
    }
  }, [id, summary, listed])
  const change = useMutation({
    mutationFn: (change: Change) => {
      const param = { id }
      return change === 'unread' ? read(api.inbox.items[':id'].unread.$post({ param })) : change === 'remove' ? read(api.inbox.items[':id'].remove.$post({ param })) : read(api.inbox.items[':id'].snooze.$post({ param, json: change }))
    },
    onMutate: (change) => {
      if (change === 'unread') isKept.current = true
    },
    onSuccess: ({ person: changed }, change) => {
      setPerson(id, changed)
      if (typeof change === 'string' || change.until !== null) onNext()
    },
    onError: () => {
      isKept.current = false
    },
  })
  if (item.isPending) return <div className="flex flex-1 items-center justify-center text-faint">Reading the item…</div>
  if (item.isError) return <div className="flex flex-1 items-center justify-center px-6 text-danger">{item.error.message}</div>
  const person = personOf(listed, item.data)
  const waiting = (outbox.data?.pending ?? []).filter((each) => inboxIdOf(each.thread)?.split('/')[0] === id)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-5 md:px-8 md:py-8">
          <div className="mb-4 flex items-center gap-2">
            <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg lg:hidden">
              <ArrowLeft className="size-4" /> Threads
            </button>
            <RoomActions item={item.data} person={person} onChange={(each) => change.mutate(each)} />
          </div>
          {change.isError && <p className="mb-3 text-[13px] text-danger">{change.error.message}</p>}
          {waiting.map((each) => (
            <div key={`${each.thread}:${each.at}`} className="mb-4 rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-[13px]">
              <span className="text-warning">Waiting for {each.device} to come online</span>
              <p className="mt-1 whitespace-pre-wrap text-muted">{each.reply.text}</p>
            </div>
          ))}
          <ItemBody item={item.data} listed={listed} deliveries={deliveries} notes={notes} onOpen={onOpen} />
        </div>
      </div>
      <Composer key={`${item.data.id}:${revisionOf(item.data)}`} item={item.data} person={person} notes={notes} onAnswered={onNext} />
    </div>
  )
}


export function InboxThread({ id, onOpen, onNext, onBack }: { readonly id: string; readonly onOpen: (id: string) => void; readonly onNext: () => void; readonly onBack: () => void }) {
  const listed = useQuery(queries.inbox())
  if (listed.isPending) return <div className="flex flex-1 items-center justify-center text-faint">Reading the inbox…</div>
  if (listed.isError) return <div className="flex flex-1 items-center justify-center px-6 text-danger">{listed.error.message}</div>
  return <ItemPane id={id} listed={listed.data} onOpen={onOpen} onNext={onNext} onBack={onBack} />
}
