import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, BellOff, Bookmark, BookmarkMinus, CheckCheck, Circle, CircleCheck, CircleDot, Copy, Ellipsis, ExternalLink, Hash } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { activityCounts, activityViews, groupNames, isFollowed, newestFirst, nextRow, rowAfter, unreadRows, viewNames, withOpen, type ActivityView, type Why } from '../../shared/activity.js'
import type { ActivityItem } from '../../shared/board.js'
import { labelDefinitions } from '../../shared/labels.js'
import { threadPath } from '../../shared/links.js'
import { chipTitle, plainReferences, withLabels } from '../../shared/mentions.js'
import { comesBackAt } from '../../shared/reminders.js'
import { remindChoices, useRemind } from '../components/remind.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Checkbox } from '../components/ui/checkbox.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { Kbd } from '../components/ui/kbd.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { copyLinkTo } from '../lib/link.js'
import { useNames } from '../lib/names.js'
import { queries, queryClient } from '../lib/query.js'
import { inboxAct, type InboxAct } from '../lib/thread-acts.js'
import { titleOf, withoutFrontMatter } from '../lib/text.js'
import { ago } from '../lib/time.js'
import { useKeptScroll } from '../lib/useKeptScroll.js'
import { useSwipe } from '../lib/useSwipe.js'
import { cn } from '../lib/utils.js'
import { boardRoute } from '../router.js'
import { OpenThread, useAuthor } from './board.js'

const groups: readonly Why[] = ['question', 'tag', 'follow']

const answerFirst = 'Answer it first'

/** A post's text in one line, without the marks of its Markdown. */
const inOneLine = (text: string) => text.replace(/\[!\w+\]/g, '').replace(/#(?:proposal|question|options)\b/gi, '').replace(/[*`]|(?:^|\s)(?:>|#+)(?=\s)/g, ' ').replace(/\s+/g, ' ').trim()

const isDone = (row: ActivityItem) => row.cleared !== null

const canBeDone = (row: ActivityItem) => row.why !== 'question' && !isDone(row)

function useInboxActs() {
  return useMutation({ mutationFn: ({ ids, act }: { readonly ids: readonly string[]; readonly act: InboxAct }) => Promise.all(ids.map((id) => inboxAct(id, act))) })
}

type RowActs = { readonly open: (row: ActivityItem) => void; readonly select: (thread: string) => void; readonly done: (row: ActivityItem) => void; readonly snooze: (thread: string | null) => void; readonly snoozed: (thread: string) => void }

function useRowItems(row: ActivityItem, { done, snoozed }: RowActs): Action[] {
  const acts = useInboxActs()
  const navigate = useNavigate()
  const remind = useRemind(row.thread)
  const act = (does: InboxAct, id = row.thread) => acts.mutate({ ids: [id], act: does })
  return [
    ...(isDone(row)
      ? []
      : [
          { label: row.why === 'question' ? `Done (${answerFirst.toLowerCase()})` : 'Done', icon: <CircleCheck />, isDisabled: !canBeDone(row), onSelect: () => done(row) },
          { label: 'Snooze', icon: <AlarmClock />, items: remindChoices((until) => remind.mutate(until, { onSuccess: () => snoozed(row.thread) }), row.thread) },
          row.isUnread && row.why !== 'question' ? { label: 'Mark as read', icon: <Circle />, onSelect: () => act('read') } : { label: 'Mark as unread', icon: <CircleDot />, onSelect: () => act('unread', row.post.id) },
        ]),
    row.saved === null ? { label: 'Save for later', icon: <Bookmark />, onSelect: () => act('save') } : { label: 'Remove from saved', icon: <BookmarkMinus />, onSelect: () => act('unsave') },
    null,
    { label: 'Copy link', icon: <Copy />, onSelect: () => copyLinkTo(threadPath(row.thread)) },
    { label: 'Open in new tab', icon: <ExternalLink />, onSelect: () => window.open(threadPath(row.thread), '_blank', 'noopener') },
    { label: 'Open channel', icon: <Hash />, onSelect: () => void navigate({ to: '/board', search: { channel: row.first.channel } }) },
    ...(isFollowed(row) ? [null, { label: 'Stop following', icon: <BellOff />, onSelect: () => act('unfollow') }] : []),
  ]
}

function SnoozeMenu({ thread, isOpen, onOpen, onSnoozed, trigger }: { readonly thread: string; readonly isOpen: boolean; readonly onOpen: (isOpen: boolean) => void; readonly onSnoozed: () => void; readonly trigger: ReactNode }) {
  const remind = useRemind(thread)
  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpen}>
      {trigger}
      <DropdownMenuContent align="end">
        <MenuActions items={remindChoices((until) => remind.mutate(until, { onSuccess: onSnoozed }), thread)} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const ActivityRow = memo(function ActivityRow({ row, isOpen, isFocused, isSelected, isSelecting, isSnoozing, acts }: { readonly row: ActivityItem; readonly isOpen: boolean; readonly isFocused: boolean; readonly isSelected: boolean; readonly isSelecting: boolean; readonly isSnoozing: boolean; readonly acts: RowActs }) {
  const sessions = useNames()
  const author = useAuthor(row.post)
  const items = useRowItems(row, acts)
  const element = useRef<HTMLDivElement>(null)
  const { wasSwiped, handlers } = useSwipe(element, canBeDone(row), () => acts.done(row))
  useEffect(() => {
    if (isFocused) element.current?.scrollIntoView({ block: 'nearest' })
  }, [isFocused])
  const label = row.label === null ? undefined : labelDefinitions[row.label]
  const title = inOneLine(chipTitle(plainReferences(titleOf(withLabels(row.first.text, row.first.references)), sessions)))
  const body = withoutFrontMatter(withLabels(row.post.text, row.post.references))
  const lines = body.split('\n').filter((line) => line.trim() !== '')
  const said = plainReferences(inOneLine((row.post.id === row.thread ? lines.slice(1) : lines).join(' ')), sessions)
  const time = row.snoozed !== null ? `Back ${comesBackAt(row.snoozed, new Date())}` : ago(row.cleared ?? row.since ?? row.at)
  return (
    <ContextMenu items={items}>
      <div data-activity={row.thread} className="relative overflow-hidden border-b border-border">
        {!isDone(row) && <div aria-hidden className={cn('absolute inset-0 flex items-center justify-end px-6 text-[15px] font-semibold md:hidden', canBeDone(row) ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground')}>{canBeDone(row) ? 'Done' : answerFirst}</div>}
        <div
          ref={element}
          role="button"
          tabIndex={-1}
          {...handlers}
          onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(row.thread))}
          onClick={(event) => !wasSwiped() && (event.target as HTMLElement).closest('button, a, input, [role=checkbox], [role=menu]') === null && acts.open(row)}
          className="group relative cursor-pointer touch-pan-y bg-background"
        >
          <div className={cn('flex flex-col gap-0.5 px-4 py-2.5 md:px-5', isOpen || isSelected ? 'bg-primary/10' : 'group-hover:bg-foreground/4', (isFocused || isOpen) && 'shadow-[inset_3px_0_0_var(--color-primary)]')}>
            <div className="flex h-5 items-center gap-2 text-[13px] text-muted-foreground">
              {label !== undefined && <span className="shrink-0 rounded-md bg-needs/15 px-1.5 py-px text-xs font-semibold text-needs">{label.name}</span>}
              <span className="shrink-0">{author}</span>
              <span className="truncate">#{row.first.channel}</span>
              {row.saved !== null && <Bookmark className="ml-auto size-3 shrink-0 fill-current text-primary" aria-label="Saved" />}
              <span className={cn('shrink-0 tabular-nums', row.saved === null && 'ml-auto')}>{time}</span>
            </div>
            <span className={cn('truncate text-[15px] leading-snug', row.isUnread && !isDone(row) ? 'font-bold text-foreground' : 'text-foreground/80')}>{title}</span>
            {said !== '' && <span className="truncate text-[13px] text-muted-foreground">{said}</span>}
          </div>
          <div className={cn('absolute top-1.5 right-3 items-center gap-0.5 rounded-md border border-border bg-card px-1', isSelecting || isSnoozing ? 'flex' : 'hidden pointer-fine:group-hover:flex has-[[data-popup-open]]:flex')}>
            <Checkbox aria-label="Select" checked={isSelected} onCheckedChange={() => acts.select(row.thread)} className="mx-1" />
            {!isDone(row) && (
              <>
                <Button variant="ghost-muted" size="icon-sm" aria-label="Done" title={canBeDone(row) ? 'Done (E)' : answerFirst} disabled={!canBeDone(row)} onClick={() => acts.done(row)}>
                  <CircleCheck />
                </Button>
                <SnoozeMenu
                  thread={row.thread}
                  isOpen={isSnoozing}
                  onOpen={(open) => acts.snooze(open ? row.thread : null)}
                  onSnoozed={() => acts.snoozed(row.thread)}
                  trigger={
                    <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Snooze" title="Snooze (H)" />}>
                      <AlarmClock />
                    </DropdownMenuTrigger>
                  }
                />
              </>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Activity actions" />}>
                <Ellipsis />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <MenuActions items={items} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </ContextMenu>
  )
})

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && target.closest('input:not([type=checkbox]), textarea, [contenteditable]') !== null

/** The threads at the top of the list are read before they are pressed. */
const readAhead = 24

/** Reads the threads this page lacks, one after another, so a press shows its thread without waiting for cmod. */
function useThreadsReadAhead(threads: readonly string[]): void {
  const key = threads.join(' ')
  const changed = useQuery(queries.activity()).dataUpdatedAt
  useEffect(() => {
    let isOn = true
    const readNext = async () => {
      for (const id of threads) {
        if (!isOn) return
        await queryClient.prefetchQuery({ ...queries.thread(id), staleTime: Infinity })
      }
    }
    const soon = window.setTimeout(() => void readNext(), 300)
    return () => {
      isOn = false
      window.clearTimeout(soon)
    }
  }, [key, changed])
}

const emptyText: Readonly<Record<ActivityView, string>> = { unread: 'Nothing needs you.', all: 'Nothing here.', saved: 'Save a thread from its menu to keep it here.', snoozed: 'A thread you snooze waits here until it comes back.', done: 'Threads you mark Done, and closed ones, are here.' }

function BarButton({ name, keyName, icon, ...props }: { readonly name: string; readonly keyName: string; readonly icon: ReactNode } & Omit<React.ComponentProps<typeof Button>, 'name'>) {
  return (
    <Button variant="ghost-muted" size="sm" aria-label={name} title={`${name} (${keyName})`} {...props}>
      <span className="sm:hidden">{icon}</span>
      <span className="max-sm:hidden">{name}</span>
      <Kbd variant="outline" className="max-sm:hidden pointer-coarse:hidden">
        {keyName}
      </Kbd>
    </Button>
  )
}

export function ActivityScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const view: ActivityView = search.show ?? 'unread'
  const activity = useQuery(queries.activity())
  const listed = useQuery({ ...queries.activityList(view === 'unread' ? 'all' : view), enabled: view !== 'unread' })
  const asked = view === 'unread' ? activity : listed
  const waiting = activity.data ?? []
  const before = useRef<{ readonly view: ActivityView; readonly rows: readonly ActivityItem[] }>({ view, rows: [] })
  const rows = useMemo(() => withOpen(view === 'unread' ? unreadRows(asked.data ?? []) : newestFirst(asked.data ?? []), before.current.view === view ? before.current.rows : [], search.thread), [view, asked.data, search.thread])
  useEffect(() => {
    before.current = { view, rows }
  }, [view, rows])
  const rowsRef = useRef<HTMLDivElement>(null)
  useKeptScroll(rowsRef, `activity ${view}`, { isReady: asked.isSuccess, endsAtBottom: false })
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [focused, setFocused] = useState<string | undefined>(undefined)
  const [snoozing, setSnoozing] = useState<string | null>(null)
  const inbox = useInboxActs()
  const openThread = useCallback((row: ActivityItem | undefined) => (setFocused(row?.thread), void navigate({ search: (was) => ({ ...was, thread: row?.thread, at: row?.post.id }) })), [navigate])
  /** Leaves a row that is answered, done, or snoozed: its thread gives way to the next one. */
  const leave = (thread: string) => {
    const next = rowAfter(rows, thread)
    if (search.thread === thread) openThread(view === 'unread' ? next : rows[rows.findIndex((row) => row.thread === thread) + 1])
    else setFocused(next?.thread)
  }
  const markDone = (row: ActivityItem) => {
    if (!canBeDone(row)) return
    inbox.mutate({ ids: [row.thread], act: 'done' })
    leave(row.thread)
  }
  const latest = useRef({ leave, markDone })
  latest.current = { leave, markDone }
  const acts = useMemo<RowActs>(
    () => ({
      open: openThread,
      select: (thread) => setSelected((was) => (was.has(thread) ? new Set([...was].filter((each) => each !== thread)) : new Set([...was, thread]))),
      done: (row) => latest.current.markDone(row),
      snooze: setSnoozing,
      snoozed: (thread) => latest.current.leave(thread),
    }),
    [openThread],
  )
  const actOnSelected = (act: InboxAct) => {
    const ids = rows.filter((row) => selected.has(row.thread) && (act !== 'done' || canBeDone(row))).map((row) => row.thread)
    inbox.mutate({ ids, act })
    setSelected(new Set())
  }
  useThreadsReadAhead(rows.slice(0, readAhead).map((row) => row.thread))
  useEffect(() => setSelected(new Set()), [view])
  const openRow = rows.find((row) => row.thread === search.thread)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector('[role=menu], [role=dialog]') !== null) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const here = focused ?? search.thread
      const does = (run: () => void) => (event.preventDefault(), run())
      if (key === 'j' || key === 'ArrowDown') return does(() => setFocused(nextRow(rows.map((row) => row.thread), here, 1)))
      if (key === 'k' || key === 'ArrowUp') return does(() => setFocused(nextRow(rows.map((row) => row.thread), here, -1)))
      if (key === 'Escape' && search.thread !== undefined) return does(() => openThread(undefined))
      const row = rows.find((each) => each.thread === here)
      if (row === undefined) return
      if (key === 'Enter') return does(() => openThread(row))
      if (key === 'x') return does(() => acts.select(row.thread))
      if (isDone(row)) return
      if (key === 'e') return does(() => markDone(row))
      if (key === 'h') return does(() => setSnoozing(row.thread))
      if (key === 'u') return does(() => inbox.mutate({ ids: [row.post.id], act: 'unread' }))
      if (key === 'r') return does(() => inbox.mutate({ ids: [row.thread], act: 'read' }))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const drawn = (row: ActivityItem) => <ActivityRow key={row.thread} row={row} isOpen={row.thread === search.thread} isFocused={row.thread === focused} isSelected={selected.has(row.thread)} isSelecting={selected.size > 0} isSnoozing={snoozing === row.thread && search.thread !== row.thread} acts={acts} />
  const buttons = openRow === undefined || isDone(openRow) ? undefined : (
    <>
      <BarButton name="Done" keyName="E" icon={<CircleCheck />} disabled={!canBeDone(openRow)} onClick={() => markDone(openRow)} {...(canBeDone(openRow) ? {} : { title: answerFirst })} />
      <SnoozeMenu thread={openRow.thread} isOpen={snoozing === openRow.thread} onOpen={(open) => setSnoozing(open ? openRow.thread : null)} onSnoozed={() => leave(openRow.thread)} trigger={<DropdownMenuTrigger render={<BarButton name="Snooze" keyName="H" icon={<AlarmClock />} />} />} />
      <BarButton name="Unread" keyName="U" icon={<CircleDot />} onClick={() => inbox.mutate({ ids: [openRow.post.id], act: 'unread' })} />
    </>
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          <Header
            className="border-b-0"
            actions={
              selected.size > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] text-muted-foreground tabular-nums">{selected.size} selected</span>
                  <Button size="sm" variant="ghost-muted" onClick={() => actOnSelected('read')}>
                    <CheckCheck /> Mark as read
                  </Button>
                  <Button size="sm" variant="ghost-muted" onClick={() => actOnSelected('done')}>
                    <CircleCheck /> Done
                  </Button>
                </div>
              )
            }
          >
            <h1 className="font-semibold">Activity</h1>
          </Header>
          <div role="tablist" className="flex shrink-0 items-center gap-5 overflow-x-auto border-b border-border px-4 md:px-5">
            {activityViews.map((to) => {
              const count = to === 'unread' ? activityCounts(waiting).unread : 0
              return (
                <button key={to} type="button" role="tab" aria-selected={view === to} onClick={() => (setFocused(undefined), void navigate({ search: { view: 'activity', show: to === 'unread' ? undefined : to } }))} className={cn('-mb-px flex shrink-0 items-center gap-1.5 border-b-2 py-2 text-[14px]', view === to ? 'border-foreground font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                  {viewNames[to]}
                  {count > 0 && <span className="text-xs font-normal text-muted-foreground tabular-nums">{count}</span>}
                </button>
              )
            })}
          </div>
          <div ref={rowsRef} className="min-h-0 flex-1 overflow-y-auto">
            {asked.isPending && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">Reading your activity…</p>}
            {asked.isError && <p className="px-6 py-16 text-center text-[13px] text-destructive">{asked.error.message}</p>}
            {inbox.isError && <p className="px-5 py-2 text-[13px] text-destructive">{inbox.error.message}</p>}
            {view === 'unread'
              ? groups.map((why) => {
                  const inGroup = rows.filter((row) => row.why === why)
                  return inGroup.length === 0 ? null : (
                    <section key={why} aria-label={groupNames[why]}>
                      <h2 className="border-b border-border px-4 pt-4 pb-1.5 text-[13px] font-semibold text-muted-foreground md:px-5">{groupNames[why]}</h2>
                      {inGroup.map(drawn)}
                    </section>
                  )
                })
              : rows.map(drawn)}
            {asked.isSuccess && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{emptyText[view]}</p>}
          </div>
        </div>
        {search.thread !== undefined && <OpenThread id={search.thread} onClose={() => openThread(undefined)} inbox={openRow === undefined ? undefined : { buttons, onNext: () => leave(openRow.thread) }} />}
      </div>
    </div>
  )
}
