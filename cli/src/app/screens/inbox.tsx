import * as Menu from '@radix-ui/react-dropdown-menu'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, ArrowLeft, ChevronDown, CircleDot, Inbox as InboxIcon, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Given, Item, Listed, Note, Person, Summary } from '../../shared/inbox.js'
import { ItemBody, type NoteActions } from '../components/inbox-item.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { actionsOf, cardStatusOf, cardTime, deliveriesOf, inView, isUnread, kindNames, needsAnswer, noteOn, personOf, projectName, revisionOf, senderTitle, statusOf, titleOf, views, type Action, type Deliveries, type View } from '../lib/inbox.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { inboxRoute } from '../router.js'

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

function Row({ item, listed, deliveries, isSelected, onOpen }: { readonly item: Summary; readonly listed: Listed; readonly deliveries: Deliveries; readonly isSelected: boolean; readonly onOpen: () => void }) {
  const person = personOf(listed, item)
  const status = cardStatusOf(item, person, listed.senders, deliveries)
  const unread = isUnread(item, person) && status === undefined
  return (
    <button type="button" data-item={item.id} onClick={onOpen} className={cn('flex w-full flex-col gap-0.5 border-b border-line px-4 py-2.5 text-left transition-colors hover:bg-hover', isSelected && 'bg-hover')}>
      <span className="flex items-center gap-2 text-xs">
        <span className={cn('size-1.5 shrink-0 rounded-full', unread ? 'bg-replied' : 'bg-transparent')} />
        <span className={cn('font-medium', status === undefined && needsAnswer(item.kind) ? 'text-accent' : 'text-faint')}>{kindNames[item.kind]}</span>
        <span className="min-w-0 truncate text-faint">
          {projectName(item.project)} · {senderTitle(item.origin.session, item.origin.agent, item.project, listed.senders)}
        </span>
        <span className="ml-auto shrink-0 text-faint tabular-nums">{ago(cardTime(item, person, deliveries))}</span>
      </span>
      <span className="flex items-baseline gap-2 pl-3.5">
        <span className={cn('min-w-0 flex-1 truncate', unread ? 'font-semibold text-fg' : 'text-muted')}>{titleOf(item)}</span>
        {status !== undefined && <span className={cn('shrink-0 text-xs', status.tone === 'requested' ? 'text-warning' : 'text-faint')}>{status.word}</span>}
      </span>
    </button>
  )
}

const menuItem = 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-[13px] outline-none data-[highlighted]:bg-hover'

function tomorrowAtNine(): string {
  const at = new Date()
  at.setDate(at.getDate() + 1)
  at.setHours(9, 0, 0, 0)
  return at.toISOString()
}

function Composer({ item, person, notes, onAnswered, onLeave }: { readonly item: Item; readonly person: Person; readonly notes: NoteActions; readonly onAnswered: () => void; readonly onLeave: () => void }) {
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
  const change = useMutation({
    mutationFn: (change: 'unread' | 'remove' | { readonly until: string | null }) =>
      change === 'unread' ? read(api.inbox.items[':id'].unread.$post({ param: { id: item.id } })) : change === 'remove' ? read(api.inbox.items[':id'].remove.$post({ param: { id: item.id } })) : read(api.inbox.items[':id'].snooze.$post({ param: { id: item.id }, json: change })),
    onSuccess: ({ person: changed }) => {
      setPerson(item.id, changed)
      onLeave()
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
        {change.isError && <p className="text-[13px] text-danger">{change.error.message}</p>}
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
          <span className="ml-auto flex items-center gap-1">
            <button type="button" title="Mark unread" aria-label="Mark unread" onClick={() => change.mutate('unread')} className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
              <CircleDot className="size-4" />
            </button>
            <Menu.Root>
              <Menu.Trigger title="Snooze" aria-label="Snooze" className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-fg">
                <AlarmClock className="size-4" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content align="end" side="top" sideOffset={6} className="z-50 min-w-44 rounded-xl border border-line bg-panel p-1 shadow-xl">
                  <Menu.Label className="px-2.5 py-1 text-xs text-faint">Snooze until</Menu.Label>
                  <Menu.Item className={menuItem} onSelect={() => change.mutate({ until: new Date(Date.now() + 3_600_000).toISOString() })}>
                    In an hour
                  </Menu.Item>
                  <Menu.Item className={menuItem} onSelect={() => change.mutate({ until: tomorrowAtNine() })}>
                    Tomorrow, 9:00
                  </Menu.Item>
                  <Menu.Item className={menuItem} onSelect={() => change.mutate({ until: new Date(Date.now() + 7 * 86_400_000).toISOString() })}>
                    Next week
                  </Menu.Item>
                  {person.snoozedUntil !== undefined && (
                    <Menu.Item className={menuItem} onSelect={() => change.mutate({ until: null })}>
                      Unsnooze
                    </Menu.Item>
                  )}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
            {person.removedAt === undefined && (
              <button type="button" title="Remove from the Inbox" aria-label="Remove from the Inbox" onClick={() => change.mutate('remove')} className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-danger">
                <Trash2 className="size-4" />
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

function ItemPane({ id, listed, deliveries, onOpen, onNext, onBack }: { readonly id: string; readonly listed: Listed; readonly deliveries: Deliveries; readonly onOpen: (id: string) => void; readonly onNext: () => void; readonly onBack: () => void }) {
  const item = useQuery(queries.inboxItem(id))
  const notes = useNotes(item.data)
  const summary = listed.items.find((each) => each.id === id)
  const revision = summary === undefined ? undefined : revisionOf(summary)
  useEffect(() => {
    if (item.data !== undefined && revision !== undefined && revision !== revisionOf(item.data)) void item.refetch()
  }, [revision, item])
  useEffect(() => {
    if (summary === undefined) return
    const seen = revisionOf(summary)
    return () => {
      const person = personOf(queryClient.getQueryData(queries.inbox().queryKey) ?? listed, summary)
      if (person.lastRead < seen) void read(api.inbox.items[':id'].read.$post({ param: { id }, json: { seen } })).then(({ person: marked }) => setPerson(id, marked))
    }
  }, [id, summary, listed])
  if (item.isPending) return <div className="flex flex-1 items-center justify-center text-faint">Reading the item…</div>
  if (item.isError) return <div className="flex flex-1 items-center justify-center px-6 text-danger">{item.error.message}</div>
  const person = personOf(listed, item.data)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-5 md:px-8 md:py-8">
          <button type="button" onClick={onBack} className="mb-4 flex items-center gap-1.5 text-[13px] text-muted hover:text-fg lg:hidden">
            <ArrowLeft className="size-4" /> Inbox
          </button>
          <ItemBody item={item.data} listed={listed} deliveries={deliveries} notes={notes} onOpen={onOpen} />
        </div>
      </div>
      <Composer key={`${item.data.id}:${revisionOf(item.data)}`} item={item.data} person={person} notes={notes} onAnswered={onNext} onLeave={onNext} />
    </div>
  )
}

export function InboxScreen() {
  const search = inboxRoute.useSearch()
  const navigate = useNavigate({ from: '/inbox' })
  const listed = useQuery(queries.inbox())
  const outbox = useQuery(queries.outbox())
  const view: View = search.view ?? 'inbox'
  const deliveries = useMemo(() => deliveriesOf(listed.data?.items ?? []), [listed.data])
  const projects = useMemo(() => [...new Set((listed.data?.items ?? []).map((item) => listed.data?.repositories[item.project] ?? item.project))].sort((a, b) => projectName(a).localeCompare(projectName(b))), [listed.data])
  const shown = useMemo(() => {
    const data = listed.data
    if (data === undefined) return []
    const now = Date.now()
    return data.items
      .filter((item) => {
        const person = personOf(data, item)
        const status = statusOf(item, person, data.senders, deliveries)
        return inView(view, status, item, person, now) && (search.project === undefined || (data.repositories[item.project] ?? item.project) === search.project)
      })
      .sort((a, b) => cardTime(b, personOf(data, b), deliveries).localeCompare(cardTime(a, personOf(data, a), deliveries)))
  }, [listed.data, view, search.project, deliveries])
  const counts = useMemo(() => {
    const data = listed.data
    if (data === undefined) return {}
    const now = Date.now()
    return Object.fromEntries(
      views.map(([each]) => [
        each,
        data.items.filter((item) => {
          const person = personOf(data, item)
          return inView(each, statusOf(item, person, data.senders, deliveries), item, person, now)
        }).length,
      ]),
    )
  }, [listed.data, deliveries])
  const open = (id: string | undefined) => void navigate({ search: (before) => ({ ...before, item: id }) })
  const next = () => {
    const index = shown.findIndex((item) => item.id === search.item)
    open(shown.find((item, at) => item.id !== search.item && at > index)?.id ?? shown.find((item) => item.id !== search.item)?.id)
  }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable=true], [role=dialog]') !== null || event.metaKey || event.ctrlKey || event.altKey) return
      const index = shown.findIndex((item) => item.id === search.item)
      const move = (by: number) => {
        const target = shown[Math.min(Math.max(index + by, 0), shown.length - 1)]
        if (target === undefined) return
        open(target.id)
        document.querySelector(`[data-item="${CSS.escape(target.id)}"]`)?.scrollIntoView({ block: 'nearest' })
      }
      if (event.key === 'j' || event.key === 'ArrowDown' || event.key === 'n') move(1)
      else if (event.key === 'k' || event.key === 'ArrowUp') move(-1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const pending = outbox.data?.pending.length ?? 0
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header
        actions={
          <Menu.Root>
            <Menu.Trigger className="flex max-w-48 items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-[13px] text-muted hover:bg-hover hover:text-fg">
              <span className="truncate">{search.project === undefined ? 'Every project' : projectName(search.project)}</span>
              <ChevronDown className="size-3.5 shrink-0" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content align="end" sideOffset={6} className="z-50 max-h-[60vh] min-w-52 overflow-y-auto rounded-xl border border-line bg-panel p-1 shadow-xl">
                <Menu.Item className={menuItem} onSelect={() => void navigate({ search: (before) => ({ ...before, project: undefined }) })}>
                  Every project
                </Menu.Item>
                <Menu.Separator className="my-1 h-px bg-line" />
                {projects.map((project) => (
                  <Menu.Item key={project} className={menuItem} onSelect={() => void navigate({ search: (before) => ({ ...before, project }) })}>
                    {projectName(project.replace(/\/\.git$/, ''))}
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        }
      >
        <h1 className="font-semibold">Inbox</h1>
        {pending > 0 && <span className="text-xs text-warning">{pending} answer{pending === 1 ? '' : 's'} waiting for an offline computer</span>}
      </Header>
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0', search.item !== undefined && 'max-lg:hidden')}>
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 py-2">
            {views.map(([each, name]) => (
              <button
                key={each}
                type="button"
                onClick={() => void navigate({ search: (before) => ({ ...before, view: each === 'inbox' ? undefined : each }) })}
                className={cn('flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px]', view === each ? 'bg-hover text-fg' : 'text-muted hover:text-fg')}
              >
                {name}
                {each !== 'all' && each !== 'archive' && (counts[each] ?? 0) > 0 && <span className="text-xs text-faint tabular-nums">{counts[each]}</span>}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {listed.isPending && <p className="px-4 py-3 text-faint">Reading the inbox…</p>}
            {listed.isError && <p className="px-4 py-3 text-danger">{listed.error.message}</p>}
            {listed.data !== undefined &&
              shown.map((item) => <Row key={item.id} item={item} listed={listed.data} deliveries={deliveries} isSelected={item.id === search.item} onOpen={() => open(item.id)} />)}
            {listed.data !== undefined && shown.length === 0 && (
              <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-faint">
                <InboxIcon className="size-6" />
                <p className="font-medium text-muted">Inbox zero</p>
                <p className="text-[13px]">An agent's next proposal, choice, question, or report shows here as it arrives.</p>
              </div>
            )}
          </div>
        </div>
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.item === undefined && 'max-lg:hidden')}>
          {search.item !== undefined && listed.data !== undefined ? (
            <ItemPane key={search.item} id={search.item} listed={listed.data} deliveries={deliveries} onOpen={(id) => open(id)} onNext={next} onBack={() => open(undefined)} />
          ) : (
            <div className="flex flex-1 items-center justify-center text-[13px] text-faint">Pick an item to read it.</div>
          )}
        </div>
      </div>
    </div>
  )
}
