import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, BellOff, Bookmark, BookmarkMinus, CircleCheck, CircleDot, Copy, Ellipsis, ExternalLink, Hash, ListChecks, SquareCheck } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { activityCounts, activityViews, isFollowed, newestFirst, nextRow, rowAfter, unreadRows, viewNames, whyNames, withOpen, type ActivityView } from '../../shared/activity.js'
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { copyLinkTo } from '../lib/link.js'
import { useNames } from '../lib/names.js'
import { queries, queryClient } from '../lib/query.js'
import { inboxAct, type InboxAct } from '../lib/thread-acts.js'
import { inOneLine, saidIn, titleOf, withoutFrontMatter } from '../lib/text.js'
import { tabLook } from '../lib/tabs.js'
import { Age } from '../components/time.js'
import { useKeptScroll } from '../lib/useKeptScroll.js'
import { useSwipe } from '../lib/useSwipe.js'
import { cn } from '../lib/utils.js'
import { boardRoute } from '../router.js'
import { Avatar, useAuthor } from '../components/post.js'
import { OpenThread } from './thread.js'
import { Loading } from '../components/loading.js'
import { noticeRefused, noticeUndo, undoLast } from '../components/notice.js'
import { useRowMotion } from '../lib/row-motion.js'

const answerFirst = 'Answer it first'

/** On a phone a thread covers the list, so it slides in, and back out. The phone's own back swipe already moves the page. */
const isMoving = () => matchMedia('(max-width: 1023px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches

const isDone = (row: ActivityItem) => row.cleared !== null

const canBeDone = (row: ActivityItem) => row.why !== 'question' && !isDone(row)

function useInboxActs() {
  return useMutation({ mutationFn: ({ ids, act }: { readonly ids: readonly string[]; readonly act: InboxAct }) => Promise.all(ids.map((id) => inboxAct(id, act))) })
}

type RowActs = { readonly open: (row: ActivityItem) => void; readonly select: (thread: string) => void; readonly done: (row: ActivityItem) => void; readonly snooze: (thread: string | null) => void; readonly snoozed: (thread: string) => void }

function useRowItems(row: ActivityItem, { done, snoozed, select }: RowActs): Action[] {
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
          ...(row.isUnread ? [] : [{ label: 'Mark as unread', icon: <CircleDot />, onSelect: () => act('unread', row.post.id) }]),
        ]),
    { label: 'Select', icon: <SquareCheck />, onSelect: () => select(row.thread) },
    row.saved === null ? { label: 'Save for later', icon: <Bookmark />, onSelect: () => act('save') } : { label: 'Remove from saved', icon: <BookmarkMinus />, onSelect: () => act('unsave') },
    null,
    { label: 'Copy link', icon: <Copy />, onSelect: () => copyLinkTo(threadPath(row.thread)) },
    { label: 'Open in new tab', icon: <ExternalLink />, onSelect: () => window.open(threadPath(row.thread), '_blank', 'noopener') },
    { label: 'Open channel', icon: <Hash />, onSelect: () => void navigate({ to: '/board', search: { channel: row.first.channel } }) },
    ...(isFollowed(row) ? [null, { label: 'Stop following', icon: <BellOff />, onSelect: () => act('unfollow') }] : []),
  ]
}

function SnoozeMenu({ thread, onClose, onSnoozed }: { readonly thread: string; readonly onClose: () => void; readonly onSnoozed: () => void }) {
  const remind = useRemind(thread)
  return (
    <DropdownMenu open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DropdownMenuTrigger render={<span aria-hidden className="h-7 w-px" />} nativeButton={false} />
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
  const isUnread = row.isUnread && !isDone(row)
  const label = row.label === null ? undefined : labelDefinitions[row.label]
  const title = inOneLine(chipTitle(plainReferences(titleOf(withLabels(row.first.text, row.first.references)), sessions)))
  const body = withoutFrontMatter(withLabels(row.post.text, row.post.references))
  const lines = body.split('\n').filter((line) => line.trim() !== '')
  const said = plainReferences(saidIn((row.post.id === row.thread && lines.length > 1 ? lines.slice(1) : lines).join('\n')), sessions)
  const time = row.snoozed !== null ? `Back ${comesBackAt(row.snoozed, new Date())}` : <Age at={row.cleared ?? row.since ?? row.at} />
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
          <div className={cn('flex gap-3 px-4 py-3 md:px-5', isOpen || isSelected ? 'bg-primary/8' : 'group-hover:bg-foreground/4', isFocused && 'shadow-[inset_2px_0_0_var(--color-primary)]')}>
            {isSelecting && <Checkbox aria-label="Select" checked={isSelected} onCheckedChange={() => acts.select(row.thread)} className="mt-3" />}
            <span className="mt-0.5 size-9 shrink-0">
              <Avatar message={row.post} name={author} size="large" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
                {row.why !== null && <span className={cn('shrink-0', isUnread && row.why !== 'follow' && 'font-medium text-primary')}>{whyNames[row.why]}</span>}
                {label !== undefined && <span className="shrink-0 rounded-md bg-needs/15 px-1.5 py-px text-[11px] font-semibold text-needs">{label.name}</span>}
                <span className="truncate">#{row.first.channel}</span>
                {row.saved !== null && <Bookmark className="ml-auto size-3 shrink-0 fill-current text-primary" aria-label="Saved" />}
                <span className={cn('shrink-0 tabular-nums', row.saved === null && 'ml-auto')}>{time}</span>
              </div>
              <span className={cn('truncate text-[15px]', !isSelecting && 'pointer-fine:group-hover:mr-10', isUnread ? 'font-bold text-foreground' : 'text-foreground/80')}>{title}</span>
              <span className="line-clamp-2 text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground/80">{author}: </span>
                {said}
              </span>
            </div>
            <span className={cn('mt-2 size-2 shrink-0 rounded-full', isUnread && 'bg-primary')} {...(isUnread && { 'aria-label': 'Unread' })} />
          </div>
          <div className={cn('absolute top-7 right-3 items-center has-[[data-popup-open]]:flex', isSnoozing ? 'flex' : 'hidden', !isSelecting && 'pointer-fine:group-hover:flex')}>
            {canBeDone(row) && (
              <Button variant="ghost-muted" size="icon-sm" aria-label="Done" title="Done (E)" onClick={() => acts.done(row)}>
                <CircleCheck />
              </Button>
            )}
            {isSnoozing && <SnoozeMenu thread={row.thread} onClose={() => acts.snooze(null)} onSnoozed={() => acts.snoozed(row.thread)} />}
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

export function ActivityScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const view: ActivityView = search.show ?? 'unread'
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set())
  const held = useQuery(queries.activity())
  const activity = useMemo(() => ({ ...held, data: held.data?.filter((row) => !leaving.has(row.thread)) }), [held.data, held.isPending, leaving])
  const listed = useQuery({ ...queries.activityList(view === 'unread' ? 'all' : view), enabled: view !== 'unread' })
  const isStill = useRef(false)
  const asked = view === 'unread' ? activity : listed
  const waiting = activity.data ?? []
  const unread = useMemo(() => unreadRows(activity.data ?? []), [activity.data])
  const before = useRef<{ readonly view: ActivityView; readonly rows: readonly ActivityItem[] }>({ view, rows: [] })
  const rows = useMemo(() => withOpen(view === 'unread' ? unreadRows(asked.data ?? []) : newestFirst(asked.data ?? []), before.current.view === view ? before.current.rows : [], search.thread), [view, asked.data, search.thread])
  useEffect(() => {
    before.current = { view, rows }
  }, [view, rows])
  const rowsRef = useRef<HTMLDivElement>(null)
  useRowMotion(rowsRef, rows.map((row) => row.thread).join(' '), isStill)
  useKeptScroll(rowsRef, `activity ${view}`, { isReady: asked.isSuccess, endsAtBottom: false })
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [focused, setFocused] = useState<string | undefined>(undefined)
  const [snoozing, setSnoozing] = useState<string | null>(null)
  const inbox = useInboxActs()
  const [moving, setMoving] = useState<{ readonly to: 'in' | 'out'; readonly thread: string } | undefined>(undefined)
  const isOver = useRef(false)
  isOver.current = search.thread !== undefined
  const shown = search.thread ?? (moving?.to === 'out' ? moving.thread : undefined)
  const openThread = useCallback((row: ActivityItem | undefined, from?: string) => (isOver.current === (row !== undefined) || !isMoving() ? undefined : setMoving({ to: row === undefined ? 'out' : 'in', thread: row?.thread ?? from ?? '' }), setFocused(row?.thread), void navigate({ search: (was) => ({ ...was, thread: row?.thread, at: row?.post.id, under: undefined }) })), [navigate])
  /** Leaves a row that is answered, done, or snoozed: its thread gives way to the next one. */
  const leave = (thread: string) => {
    const next = rowAfter(rows, thread)
    if (search.thread === thread) openThread(view === 'unread' ? next : rows[rows.findIndex((row) => row.thread === thread) + 1])
    else setFocused(next?.thread)
  }
  const markDone = (row: ActivityItem) => {
    if (!canBeDone(row)) return
    const back = () => setLeaving((was) => new Set([...was].filter((each) => each !== row.thread)))
    setLeaving((was) => new Set([...was, row.thread]))
    const forget = noticeUndo('done', () => (back(), inbox.mutate({ ids: [row.post.id], act: 'unread' })))
    inboxAct(row.thread, 'done').catch((error: unknown) => (back(), forget(), noticeRefused('Not done', error instanceof Error ? error.message : String(error))))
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
  const markSelectedDone = () => {
    inbox.mutate({ ids: rows.filter((row) => selected.has(row.thread) && canBeDone(row)).map((row) => row.thread), act: 'done' })
    setSelected(new Set())
  }
  const isAllSelected = rows.length > 0 && rows.every((row) => selected.has(row.thread))
  useThreadsReadAhead(rows.slice(0, readAhead).map((row) => row.thread))
  useEffect(() => setSelected(new Set()), [view])
  /** With a thread open, the next row's thread opens in its place. */
  const step = (by: 1 | -1) => {
    const thread = nextRow(rows.map((row) => row.thread), focused ?? search.thread, by)
    if (search.thread === undefined) setFocused(thread)
    else if (thread !== search.thread) openThread(rows.find((row) => row.thread === thread))
  }
  useEffect(() => {
    for (const list of ['all', 'saved', 'snoozed', 'done'] as const) void queryClient.prefetchQuery(queries.activityList(list))
  }, [])
  const openRow = rows.find((row) => row.thread === search.thread)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'z' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !isTyping(event.target) && undoLast()) return event.preventDefault()
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector('[role=menu], [role=dialog]') !== null) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const here = focused ?? search.thread
      const does = (run: () => void) => (event.preventDefault(), run())
      if (key === 'j' || key === 'ArrowDown') return does(() => step(1))
      if (key === 'k' || key === 'ArrowUp') return does(() => step(-1))
      if (key === 'Escape' && selected.size > 0) return does(() => setSelected(new Set()))
      if (key === 'Escape' && search.thread !== undefined) return does(() => openThread(undefined))
      const row = rows.find((each) => each.thread === here)
      if (row === undefined) return
      if (key === 'Enter') return does(() => openThread(row))
      if (key === 'x') return does(() => acts.select(row.thread))
      if (isDone(row)) return
      if (key === 'e') return does(() => ((isStill.current = canBeDone(row)), markDone(row)))
      if (key === 'h') return does(() => setSnoozing(row.thread))
      if (key === 'u') return does(() => inbox.mutate({ ids: [row.post.id], act: 'unread' }))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const drawn = (row: ActivityItem) => <ActivityRow key={row.thread} row={row} isOpen={row.thread === search.thread} isFocused={row.thread === focused} isSelected={selected.has(row.thread)} isSelecting={selected.size > 0} isSnoozing={snoozing === row.thread && search.thread !== row.thread} acts={acts} />
  const buttons = openRow !== undefined && snoozing === openRow.thread && <SnoozeMenu thread={openRow.thread} onClose={() => setSnoozing(null)} onSnoozed={() => leave(openRow.thread)} />
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 overflow-x-clip">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', shown !== undefined && moving === undefined && 'max-lg:invisible', moving !== undefined && `screen-under-${moving.to}`)}>
          <Header
            actions={
              selected.size === 0 ? (
                <Button size="sm" variant="ghost-muted" disabled={unread.length === 0} title="Open the first unread. J goes to the next one" onClick={() => openThread(unread[0])}>
                  <ListChecks />
                  <span className="max-sm:sr-only">Catch up ({unread.length})</span>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] text-muted-foreground tabular-nums">{selected.size} selected</span>
                  <Button size="sm" variant="ghost-muted" onClick={() => setSelected(isAllSelected ? new Set() : new Set(rows.map((row) => row.thread)))}>
                    {isAllSelected ? 'Clear' : 'Select all'}
                  </Button>
                  <Button size="sm" variant="ghost-muted" onClick={markSelectedDone}>
                    <CircleCheck /> Done
                  </Button>
                </div>
              )
            }
          >
            <h1 className="font-semibold">Activity</h1>
          </Header>
          <div role="tablist" className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-2 md:px-3">
            {activityViews.map((to) => {
              const count = to === 'unread' ? activityCounts(waiting).unread : 0
              return (
                <button key={to} type="button" role="tab" aria-selected={view === to} onClick={() => (setFocused(undefined), void navigate({ search: { view: 'activity', show: to === 'unread' ? undefined : to } }))} className={tabLook(view === to)}>
                  {viewNames[to]}
                  {count > 0 && <span className="ml-1.5 text-xs font-normal text-muted-foreground tabular-nums">{count}</span>}
                </button>
              )
            })}
          </div>
          <div ref={rowsRef} className="relative min-h-0 flex-1 overflow-y-auto">
            {asked.isPending && <Loading shape="posts" />}
            {asked.isError && <p className="px-6 py-16 text-center text-[13px] text-destructive">{asked.error.message}</p>}
            {inbox.isError && <p className="px-5 py-2 text-[13px] text-destructive">{inbox.error.message}</p>}
            {rows.map(drawn)}
            {asked.isSuccess && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{emptyText[view]}</p>}
          </div>
        </div>
        {shown !== undefined && <OpenThread id={shown} onClose={() => openThread(undefined, shown)} move={{ to: moving?.to, onEnd: () => setMoving(undefined) }} inbox={openRow === undefined ? undefined : { buttons, onNext: () => leave(openRow.thread) }} />}
      </div>
    </div>
  )
}
