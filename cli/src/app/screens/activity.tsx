import { isDirect } from '../lib/dms.js'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, Bookmark, BookmarkMinus, Check, CircleDot, Copy, Ellipsis, ExternalLink, Hash, ListChecks, SquareCheck } from 'lucide-react'
import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { activityViews, isUnanswered, newestFirst, nextRow, rowAfter, unansweredAfter, unreadCount, unreadRows, viewNames, whyNames, withOpen, type ActivityView } from '../../shared/activity.js'
import type { ActivityItem } from '../../shared/board.js'
import { labelDefinitions } from '../../shared/labels.js'
import { threadPath } from '../../shared/links.js'
import { comesBackAt } from '../../shared/reminders.js'
import { remindChoices, useRemind } from '../components/remind.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Checkbox } from '../components/ui/checkbox.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { copyLinkTo } from '../lib/link.js'
import { useNames } from '../lib/names.js'
import { useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { inboxAct, type InboxAct } from '../lib/thread-acts.js'
import { saidAfterTitle, saidIn, titleOf } from '../lib/text.js'
import { tabLook } from '../lib/tabs.js'
import { Age } from '../components/time.js'
import { useKeptScroll } from '../lib/useKeptScroll.js'
import { useSwipe } from '../lib/useSwipe.js'
import { cn } from '../lib/utils.js'
import { boardRoute } from '../router.js'
import { ThreadLabels } from '../components/label.js'
import { threadLevelsItem, useThreadLevels } from '../components/notification-settings.js'
import { Avatar, useAuthor } from '../components/post.js'
import { OpenThread } from './thread.js'
import { Loading } from '../components/loading.js'
import { useRowMotion } from '../lib/row-motion.js'
import { useScreenMotion } from '../lib/screen-motion.js'
import { hasBox, writeIn } from '../lib/thread-box.js'

const isDone = (row: ActivityItem) => row.cleared !== null

const canBeDone = (row: ActivityItem) => !isDone(row)

function useInboxActs() {
  return useMutation({ mutationFn: ({ ids, act }: { readonly ids: readonly string[]; readonly act: InboxAct }) => Promise.all(ids.map((id) => inboxAct(id, act))) })
}

type RowActs = { readonly point: (thread: string) => void; readonly open: (row: ActivityItem) => void; readonly select: (thread: string) => void; readonly done: (row: ActivityItem) => void; readonly snooze: (thread: string | null) => void; readonly snoozed: (thread: string) => void; readonly snoozedByKey: (thread: string) => void }

function useRowItems(row: ActivityItem, { done, snoozed, select }: RowActs): Action[] {
  const acts = useInboxActs()
  const navigate = useNavigate()
  const remind = useRemind(row.thread)
  const level = useThreadLevels()(row.thread)
  const act = (does: InboxAct, id = row.thread) => acts.mutate({ ids: [id], act: does })
  return [
    ...(isDone(row)
      ? []
      : [
          { label: 'Done', shortcut: 'E', icon: <Check />, onSelect: () => done(row) },
          { label: 'Snooze', shortcut: 'H', icon: <AlarmClock />, items: remindChoices((until) => (remind.mutate(until), snoozed(row.thread)), row.thread) },
        ]),
    ...(isUnanswered(row) && !isDone(row) ? [] : [{ label: 'Mark as unread', shortcut: 'U', icon: <CircleDot />, onSelect: () => act('unread', row.post.id) }]),
    threadLevelsItem(row.thread, level),
    { label: 'Select', shortcut: 'X', icon: <SquareCheck />, onSelect: () => select(row.thread) },
    row.saved === null ? { label: 'Save for later', icon: <Bookmark />, onSelect: () => act('save') } : { label: 'Remove from saved', icon: <BookmarkMinus />, onSelect: () => act('unsave') },
    null,
    { label: 'Copy link', icon: <Copy />, onSelect: () => copyLinkTo(threadPath(row.thread)) },
    { label: 'Open in new tab', icon: <ExternalLink />, onSelect: () => window.open(threadPath(row.thread), '_blank', 'noopener') },
    { label: isDirect(row.first.channel) ? 'Open conversation' : 'Open channel', icon: <Hash />, onSelect: () => void navigate({ to: '/board', search: { channel: row.first.channel } }) },
  ]
}

function SnoozeMenu({ thread, onClose, onSnoozed }: { readonly thread: string; readonly onClose: () => void; readonly onSnoozed: () => void }) {
  const remind = useRemind(thread)
  return (
    <DropdownMenu open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DropdownMenuTrigger render={<span aria-hidden className="h-7 w-px" />} nativeButton={false} />
      <DropdownMenuContent align="end">
        <MenuActions items={remindChoices((until) => (remind.mutate(until), onSnoozed()), thread)} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const ActivityRow = memo(function ActivityRow({ row, isOpen, isLastOpen, isFocused, isSelected, isSelecting, isSnoozing, acts }: { readonly row: ActivityItem; readonly isOpen: boolean; readonly isLastOpen: boolean; readonly isFocused: boolean; readonly isSelected: boolean; readonly isSelecting: boolean; readonly isSnoozing: boolean; readonly acts: RowActs }) {
  const sessions = useNames()
  const author = useAuthor(row.post)
  const items = useRowItems(row, acts)
  const element = useRef<HTMLDivElement>(null)
  const { wasSwiped, handlers } = useSwipe(element, canBeDone(row), () => acts.done(row))
  useEffect(() => {
    if (isFocused && element.current?.matches(':hover') === false) element.current.scrollIntoView({ block: 'nearest' })
  }, [isFocused])
  const isUnread = isUnanswered(row) && !isDone(row)
  const label = row.label === null ? undefined : labelDefinitions[row.label]
  const title = titleOf(row.first.text, sessions, row.first.references)
  const said = (row.post.id === row.thread ? saidAfterTitle : saidIn)(row.post.text, sessions, row.post.references)
  const time = row.snoozed !== null ? `Back ${comesBackAt(row.snoozed, new Date())}` : <Age at={row.cleared ?? row.since ?? row.at} />
  return (
    <ContextMenu items={items}>
      <div data-activity={row.thread} className="relative overflow-hidden border-b border-border">
        {!isDone(row) && <div aria-hidden className="absolute inset-0 flex items-center justify-end bg-emerald-500 px-6 text-[15px] font-semibold text-white md:hidden">Done</div>}
        <div
          ref={element}
          role="button"
          tabIndex={-1}
          {...handlers}
          onPointerMove={(event) => event.pointerType === 'mouse' && (event.movementX !== 0 || event.movementY !== 0) && acts.point(row.thread)}
          onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(row.thread))}
          onClick={(event) => !wasSwiped() && (event.target as HTMLElement).closest('button, a, input, [role=checkbox], [role=menu]') === null && acts.open(row)}
          className="group relative cursor-pointer touch-pan-y bg-background"
        >
          <div className={cn('flex gap-3 px-4 py-3 md:px-5', isOpen || isSelected ? 'bg-primary/8' : isFocused && 'pointer-fine:bg-foreground/4', isLastOpen && 'max-lg:bg-primary/15 max-lg:shadow-[inset_3px_0_0_var(--color-primary)]', isFocused && 'lg:shadow-[inset_2px_0_0_var(--color-primary)]')}>
            {isSelecting && <Checkbox aria-label="Select" checked={isSelected} onCheckedChange={() => acts.select(row.thread)} className="mt-3" />}
            <span className="mt-0.5 size-9 shrink-0">
              <Avatar message={row.post} name={author} size="large" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
                {row.why !== null && label === undefined && <span className={cn('shrink-0', isUnread && row.why !== 'follow' && 'font-medium text-primary')}>{whyNames[row.why]}</span>}
                {label !== undefined && <span className={cn('shrink-0 rounded-md px-1.5 py-px text-[11px] font-semibold', row.why === 'question' ? 'bg-needs/15 text-needs' : 'bg-foreground/8 text-foreground')}>{label.name}</span>}
                <span className="truncate">{isDirect(row.first.channel) ? 'Direct message' : `#${row.first.channel}`}</span>
                {row.saved !== null && <Bookmark className="ml-auto size-3 shrink-0 fill-current text-primary" aria-label="Saved" />}
                <span className={cn('shrink-0 tabular-nums', row.saved === null && 'ml-auto')}>{time}</span>
              </div>
              <span className={cn('truncate text-[15px]', !isSelecting && isFocused && 'pointer-fine:mr-10', isUnread ? 'font-bold text-foreground' : 'text-foreground/80')}>{title}</span>
              <span className="line-clamp-2 text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground/80">{author}: </span>
                {said}
              </span>
              <ThreadLabels message={row.first} />
            </div>
            <span className={cn('mt-2 size-2 shrink-0 rounded-full', isUnread && 'bg-primary')} {...(isUnread && { 'aria-label': 'Unread' })} />
          </div>
          <div className={cn('absolute top-7 right-3 items-center has-[[data-popup-open]]:flex', isSnoozing ? 'flex' : 'hidden', !isSelecting && isFocused && 'pointer-fine:flex')}>
            {canBeDone(row) && (
              <Button variant="ghost-muted" size="icon-sm" aria-label="Done" title={isTyping(document.activeElement) ? 'Done' : 'Done (E)'} onClick={() => acts.done(row)}>
                <Check />
              </Button>
            )}
            {isSnoozing && <SnoozeMenu thread={row.thread} onClose={() => acts.snooze(null)} onSnoozed={() => acts.snoozedByKey(row.thread)} />}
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
  const changed = useShown(queries.activity()).dataUpdatedAt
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

/** More rows than the tallest screen shows. */
const firstDrawn = 30

export function ActivityScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const view: ActivityView = search.show ?? 'unread'
  const activity = useShown(queries.activity())
  const listed = useShown({ ...queries.activityList(view === 'unread' ? 'all' : view), enabled: view !== 'unread' })
  const isStill = useRef(false)
  const asked = view === 'unread' ? activity : listed
  const waiting = activity.data ?? []
  const unanswered = useMemo(() => unreadRows(activity.data ?? []).filter(isUnanswered), [activity.data])
  /** The row opened last, also while a link in it shows a thread with no row. It keeps its place, and on a phone its mark, so going back finds it. */
  const lastOpen = useRef<string | undefined>(undefined)
  if (asked.data?.some((row) => row.thread === search.thread)) lastOpen.current = search.thread
  const before = useRef<{ readonly view: ActivityView; readonly rows: readonly ActivityItem[] }>({ view, rows: [] })
  const rows = useMemo(() => withOpen(view === 'unread' ? unreadRows(asked.data ?? []) : newestFirst(asked.data ?? []), before.current.view === view ? before.current.rows : [], lastOpen.current), [view, asked.data, search.thread])
  useEffect(() => {
    before.current = { view, rows }
  }, [view, rows])
  /** A press draws the rows of the first screens in its own frame, and the rest right after. */
  const isWhole = useDeferredValue(view, null) === view
  const rowsRef = useRef<HTMLDivElement>(null)
  const order = rows.map((row) => row.thread).join(' ')
  useRowMotion(rowsRef, order, isStill)
  useKeptScroll(rowsRef, `activity ${view}`, { isReady: asked.isSuccess && isWhole, endsAtBottom: false })
  /** From going back to the list until they touch it, news moves the list and not the row they left. */
  const isFinding = useRef(false)
  useLayoutEffect(() => {
    isFinding.current = search.thread === undefined && matchMedia('(max-width: 1023px)').matches
  }, [search.thread])
  useLayoutEffect(() => {
    const list = rowsRef.current
    const row = list?.querySelector<HTMLElement>(`[data-activity="${lastOpen.current}"]`)
    if (!isFinding.current || !list || !row) return
    // The row's own place, because scrollIntoView goes by where a row still sliding for news is drawn.
    list.scrollTop = Math.min(row.offsetTop, Math.max(list.scrollTop, row.offsetTop + row.offsetHeight - list.clientHeight))
  }, [search.thread, order])
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [focused, setFocused] = useState<string | undefined>(undefined)
  const [snoozing, setSnoozing] = useState<string | null>(null)
  const inbox = useInboxActs()
  const screens = useScreenMotion(search.thread)
  const { start } = screens
  /** The thread the list's own keys opened. The cursor stays out of its box, so they go on. */
  const [walkedTo, setWalkedTo] = useState<string>()
  const openThread = useCallback((row: ActivityItem | undefined, isWriting = false) => (start(row?.thread), setWalkedTo(isWriting ? undefined : row?.thread), setFocused(row?.thread), void navigate({ search: (was) => ({ ...was, thread: row?.thread, at: row?.post.id, under: undefined }) })), [navigate, start])
  /** Leaves a row that is done, snoozed, or answered with ⌘Return, which writes on in the next one not answered. */
  const leave = (thread: string, isWriting = false) => {
    const next = isWriting ? unansweredAfter(rows, thread) : rowAfter(rows, thread)
    if (search.thread === thread) openThread(view === 'unread' ? next : rows[rows.findIndex((row) => row.thread === thread) + 1], isWriting)
    else setFocused(next?.thread)
  }
  const markDone = (row: ActivityItem) => {
    if (!canBeDone(row)) return
    inbox.mutate({ ids: [row.thread], act: 'done' })
    leave(row.thread)
  }
  /** What a key did moves nothing: the row is gone in the next frame. */
  const leaveByKey = (thread: string, isWriting = false) => ((isStill.current = true), leave(thread, isWriting))
  const latest = useRef({ leave, leaveByKey, markDone })
  latest.current = { leave, leaveByKey, markDone }
  /** The pointer and the arrow keys mark one row between them, as in Linear, and every key acts on it. An open menu keeps the mark on its row. */
  const point = useCallback((thread: string | undefined) => document.querySelector('[role=menu]') === null && setFocused(thread), [])
  const acts = useMemo<RowActs>(
    () => ({
      point,
      open: (row) => (openThread(row, true), writeIn(row.thread)),
      select: (thread) => setSelected((was) => (was.has(thread) ? new Set([...was].filter((each) => each !== thread)) : new Set([...was, thread]))),
      done: (row) => latest.current.markDone(row),
      snooze: setSnoozing,
      snoozed: (thread) => latest.current.leave(thread),
      snoozedByKey: (thread) => latest.current.leaveByKey(thread),
    }),
    [openThread, point],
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
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector('[role=menu], [role=dialog]') !== null) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const here = focused ?? search.thread
      const does = (run: () => void) => (event.preventDefault(), run())
      if (key === 'ArrowDown') return does(() => step(1))
      if (key === 'ArrowUp') return does(() => step(-1))
      if (key === 'Escape' && selected.size > 0) return does(() => setSelected(new Set()))
      if (key === 'Escape' && search.thread !== undefined) return does(() => openThread(undefined))
      const row = rows.find((each) => each.thread === here)
      if (row === undefined) return
      if (key === 'Enter') return does(() => acts.open(row))
      if (key === 'x') return does(() => acts.select(row.thread))
      if (search.thread !== undefined && search.thread !== walkedTo && !hasBox(search.thread)) return // Typed before the box is there.
      if (key === 'e') return does(() => ((isStill.current = canBeDone(row)), markDone(row)))
      if (key === 'h' && canBeDone(row)) return does(() => setSnoozing(row.thread))
      if (key === 'u') return does(() => inbox.mutate({ ids: [row.post.id], act: 'unread' }))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const drawn = (row: ActivityItem) => <ActivityRow key={row.thread} row={row} isOpen={row.thread === search.thread} isLastOpen={row.thread === lastOpen.current} isFocused={row.thread === focused} isSelected={selected.has(row.thread)} isSelecting={selected.size > 0} isSnoozing={snoozing === row.thread && search.thread !== row.thread} acts={acts} />
  const buttons = openRow !== undefined && snoozing === openRow.thread && <SnoozeMenu thread={openRow.thread} onClose={() => setSnoozing(null)} onSnoozed={() => leaveByKey(openRow.thread)} />
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 overflow-x-clip">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', screens.under)}>
          <Header
            actions={
              selected.size === 0 ? (
                <Button size="sm" variant="ghost-muted" disabled={unanswered.length === 0} title="Open the first one you have not answered. The down arrow goes to the next one" onClick={() => openThread(unanswered[0])}>
                  <ListChecks />
                  <span className="max-sm:sr-only">Catch up ({unanswered.length})</span>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] text-muted-foreground tabular-nums">{selected.size} selected</span>
                  <Button size="sm" variant="ghost-muted" onClick={() => setSelected(isAllSelected ? new Set() : new Set(rows.map((row) => row.thread)))}>
                    {isAllSelected ? 'Clear' : 'Select all'}
                  </Button>
                  <Button size="sm" variant="ghost-muted" onClick={markSelectedDone}>
                    <Check /> Done
                  </Button>
                </div>
              )
            }
          >
            <h1 className="font-semibold">Activity</h1>
          </Header>
          <div role="tablist" className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-2 md:px-3">
            {activityViews.map((to) => {
              const count = to === 'unread' ? unreadCount(waiting) : 0
              return (
                <button key={to} type="button" role="tab" aria-selected={view === to} onClick={() => ((isStill.current = true), setFocused(undefined), void navigate({ search: { view: 'activity', show: to === 'unread' ? undefined : to } }))} className={tabLook(view === to)}>
                  {viewNames[to]}
                  {count > 0 && <span className="ml-1.5 text-xs font-normal text-muted-foreground tabular-nums">{count}</span>}
                </button>
              )
            })}
          </div>
          <div ref={rowsRef} onPointerDown={() => (isFinding.current = false)} onPointerLeave={(event) => event.pointerType === 'mouse' && point(search.thread)} className="relative min-h-0 flex-1 overflow-y-auto">
            {asked.isPending && <Loading shape="posts" />}
            {asked.isError && <p className="px-6 py-16 text-center text-[13px] text-destructive">{asked.error.message}</p>}
            {(isWhole ? rows : rows.slice(0, firstDrawn)).map(drawn)}
            {asked.isSuccess && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{emptyText[view]}</p>}
          </div>
        </div>
        {screens.shown !== undefined && <OpenThread id={screens.shown} isWriting={screens.shown !== walkedTo} onClose={() => openThread(undefined)} move={screens.move} inbox={openRow === undefined ? undefined : { buttons, onNext: () => leaveByKey(openRow.thread, true), onDone: canBeDone(openRow) ? () => markDone(openRow) : undefined }} />}
      </div>
    </div>
  )
}
