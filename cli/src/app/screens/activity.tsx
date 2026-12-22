import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, BellOff, Bookmark, BookmarkMinus, CheckCheck, Circle, CircleCheck, CircleDot, Copy, Ellipsis, ExternalLink, Hash, ListChecks } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { activityCounts, activityFilters, activityRows, filterNames, isForYou, listOf, nextRow, reasonOf, type ActivityFilter } from '../../shared/activity.js'
import type { ActivityItem, BoardMessage } from '../../shared/board.js'
import { threadPath } from '../../shared/links.js'
import { chipTitle, nameOf, plainReferences, withLabels } from '../../shared/mentions.js'
import { useMentionables } from '../components/mention.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { Checkbox } from '../components/ui/checkbox.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { copyLinkTo } from '../lib/link.js'
import { useNames } from '../lib/names.js'
import { queries, queryClient } from '../lib/query.js'
import { inboxAct, type InboxAct } from '../lib/thread-acts.js'
import { titleOf, withoutFrontMatter } from '../lib/text.js'
import { ago } from '../lib/time.js'
import { useKeptScroll } from '../lib/useKeptScroll.js'
import { cn } from '../lib/utils.js'
import { boardRoute } from '../router.js'
import { Avatar, glyphs, OpenThread, useAuthor } from './board.js'
import { remindChoices, useRemind } from '../components/remind.js'

const reasonNames: Readonly<Record<string, string>> = { review: 'Waits on you', mention: 'Mentioned you', answer: 'Answered you', task: 'Your task', reaction: 'Reacted to your post', thread: 'Thread reply', channel: 'In your channels' }

export function useInboxActs() {
  return useMutation({ mutationFn: ({ threads, act }: { readonly threads: readonly string[]; readonly act: InboxAct }) => Promise.all(threads.map((thread) => inboxAct(thread, act))) })
}

function useRowItems(item: ActivityItem, channel: string): Action[] {
  const acts = useInboxActs()
  const navigate = useNavigate()
  const remind = useRemind(item.thread)
  const act = (does: InboxAct) => acts.mutate({ threads: [item.thread], act: does })
  return [
    item.unread > 0 ? { label: 'Mark as read', icon: <Circle />, onSelect: () => act('read') } : { label: 'Mark as unread', icon: <CircleDot />, onSelect: () => act('unread') },
    { label: 'Clear', icon: <CircleCheck />, onSelect: () => act('done') },
    { label: 'Remind me about this', icon: <AlarmClock />, items: remindChoices(remind.mutate, item.thread) },
    item.saved === null ? { label: 'Save for later', icon: <Bookmark />, onSelect: () => act('save') } : { label: 'Remove from saved', icon: <BookmarkMinus />, onSelect: () => act('unsave') },
    null,
    { label: 'Copy link', icon: <Copy />, onSelect: () => copyLinkTo(threadPath(item.thread)) },
    { label: 'Open in new tab', icon: <ExternalLink />, onSelect: () => window.open(threadPath(item.thread), '_blank', 'noopener') },
    { label: 'Open channel', icon: <Hash />, onSelect: () => void navigate({ to: '/board', search: { channel } }) },
    null,
    { label: 'Turn off notifications for replies', icon: <BellOff />, onSelect: () => act('unfollow') },
  ]
}

function ReactionLine({ item }: { readonly item: ActivityItem }) {
  const sessions = useNames()
  const post = useQuery(queries.post(item.unreadFrom ?? item.thread)).data?.post
  if (post === undefined) return <span className="text-[13px] text-muted-foreground/70">Reading the reaction…</span>
  const who = Object.entries(post.reactions).flatMap(([emoji, actors]) => (Array.isArray(actors) ? actors.filter((actor): actor is string => typeof actor === 'string' && actor !== 'person').map((actor) => `${nameOf(actor.replace(/^person\+/, ''), sessions)} ${glyphs[emoji] ?? `:${emoji}:`}`) : []))
  return (
    <span className="line-clamp-2 text-[13px] text-muted-foreground">
      <span className="font-medium text-foreground/80">{who.join(', ')}</span> on your post: {plainReferences(withoutFrontMatter(withLabels(post.text, post.references)).replace(/\s+/g, ' ').trim(), sessions)}
    </span>
  )
}

const ActivityRow = memo(function ActivityRow({ item, first, shown, isOpen, isFocused, isSelected, isSelecting, openRow, selectRow }: { readonly item: ActivityItem; readonly first: BoardMessage; readonly shown: BoardMessage; readonly isOpen: boolean; readonly isFocused: boolean; readonly isSelected: boolean; readonly isSelecting: boolean; readonly openRow: (thread: string) => void; readonly selectRow: (thread: string) => void }) {
  const onOpen = () => openRow(item.thread)
  const onSelect = () => selectRow(item.thread)
  const sessions = useNames()
  const author = useAuthor(shown)
  const items = useRowItems(item, first.channel)
  const isUnread = item.unread > 0
  useEffect(() => {
    if (isFocused) document.querySelector(`[data-activity="${CSS.escape(item.thread)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [isFocused, item.thread])
  return (
    <ContextMenu items={items}>
      <div role="button" tabIndex={-1} data-activity={item.thread} onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(item.thread))} onClick={(event) => (event.target as HTMLElement).closest('button, a, input, [role=checkbox], [role=menu]') === null && onOpen()} className={cn('group relative flex cursor-pointer gap-3 border-b border-border px-4 py-3 md:px-5', isOpen || isSelected ? 'bg-primary/8' : 'hover:bg-foreground/4', isFocused && 'shadow-[inset_2px_0_0_var(--color-primary)]')}>
        <Checkbox aria-label="Select" checked={isSelected} onCheckedChange={() => onSelect()} className={cn('mt-3', !isSelecting && !isSelected && 'opacity-0 group-hover:opacity-100')} />
        <span className="mt-0.5 size-9 shrink-0">
          <Avatar message={shown} name={author} size="large" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
            <span className={cn('shrink-0', isForYou(item) && 'font-medium text-primary')}>{reasonNames[reasonOf(item)] ?? ''}</span>
            <span className="truncate">#{first.channel}</span>
            {item.saved !== null && <Bookmark className="ml-auto size-3 shrink-0 fill-current text-primary" aria-label="Saved" />}
            <span className={cn('shrink-0 tabular-nums', item.saved === null && 'ml-auto')}>{ago(item.cleared ?? item.at)}</span>
          </div>
          <span className={cn('truncate text-[15px]', isUnread ? 'font-bold text-foreground' : 'text-foreground/80')}>{chipTitle(plainReferences(titleOf(withLabels(first.text, first.references)), sessions))}</span>
          {item.reasons.includes('reaction') ? (
            <ReactionLine item={item} />
          ) : (
            <span className="line-clamp-2 text-[13px] text-muted-foreground">
              <span className="font-medium text-foreground/80">{author}: </span>
              {plainReferences(withoutFrontMatter(withLabels(shown.text, shown.references)).replace(/\s+/g, ' ').trim(), sessions)}
            </span>
          )}
        </div>
        {isUnread && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
        <div className="absolute top-2 right-3 hidden group-hover:flex has-[[data-popup-open]]:flex">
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

export function ActivityScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const filter: ActivityFilter = search.show ?? 'all'
  const activity = useQuery(queries.activity())
  const list = listOf(filter)
  const listed = useQuery({ ...queries.activityList(list ?? 'saved'), enabled: list !== undefined })
  const items = activity.data ?? []
  const shownQuery = list === undefined ? activity : listed
  const rows = (list === undefined ? activityRows(items, filter) : (listed.data ?? [])).filter((item) => item.first !== null)
  const rowsRef = useRef<HTMLDivElement>(null)
  useKeptScroll(rowsRef, `activity ${filter}`, { isReady: shownQuery.isSuccess, endsAtBottom: false })
  const counts = activityCounts(items)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [focused, setFocused] = useState<string | undefined>(undefined)
  const [catchingUp, setCatchingUp] = useState(false)
  const acts = useInboxActs()
  const open = useCallback((thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) }), [navigate])
  const openRow = useCallback((thread: string) => (setFocused(thread), open(thread)), [open])
  const toggle = useCallback((thread: string) => setSelected((before) => (before.has(thread) ? new Set([...before].filter((each) => each !== thread)) : new Set([...before, thread]))), [])
  const isAll = rows.length > 0 && rows.every((item) => selected.has(item.thread))
  const unreadOldest = activityRows(items, 'unreads').filter((item) => item.first !== null).reverse()
  const actOnSelected = (act: InboxAct) => (acts.mutate({ threads: [...selected], act }), setSelected(new Set()))
  const catchUp = (keep: boolean) => {
    const current = search.thread
    if (current !== undefined) acts.mutate({ threads: [current], act: keep ? 'unread' : 'read' })
    const next = unreadOldest.find((item) => item.thread !== current && (current === undefined || item.at > (items.find((each) => each.thread === current)?.at ?? '')))
    if (next === undefined) return (setCatchingUp(false), open(undefined))
    open(next.thread)
  }
  useThreadsReadAhead(rows.slice(0, readAhead).map((item) => item.thread))
  useEffect(() => setSelected(new Set()), [filter])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector('[role=menu], [role=dialog]') !== null) return
      const threads = rows.map((item) => item.thread)
      const here = focused ?? search.thread
      if (catchingUp && (event.key === 'j' || event.key === 'ArrowRight')) return (event.preventDefault(), catchUp(false))
      if (catchingUp && event.key === 'u') return (event.preventDefault(), catchUp(true))
      if (catchingUp && event.key === 'Escape') return (event.preventDefault(), setCatchingUp(false), open(undefined))
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') return (event.preventDefault(), setFocused(nextRow(threads, here, event.key === 'ArrowDown' ? 1 : -1)))
      if (here === undefined) return
      if (event.key === 'Enter') return (event.preventDefault(), open(here))
      if (event.key === 'r' || event.key === 'R') return acts.mutate({ threads: [here], act: 'read' })
      if (event.key === 'c' || event.key === 'C') return (acts.mutate({ threads: [here], act: 'done' }), setFocused(nextRow(threads, here, 1)))
      if (event.key === 'x' || event.key === 'X') return toggle(here)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const filterButton = (to: ActivityFilter) => {
    const count = to === 'unreads' ? counts.unread : to === 'mentions' ? counts.forYou : 0
    return (
      <button key={to} type="button" role="tab" aria-selected={filter === to} onClick={() => void navigate({ search: (before) => ({ ...before, show: to === 'all' ? undefined : to }) })} className={cn('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px]', filter === to ? 'border-foreground/40 bg-accent font-medium text-foreground' : 'border-border text-muted-foreground hover:text-foreground')}>
        {filterNames[to]}
        {count > 0 && <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', to === 'mentions' ? 'bg-destructive text-white' : 'bg-muted text-muted-foreground')}>{count}</span>}
      </button>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          <Header
            actions={
              selected.size > 0 ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] text-muted-foreground tabular-nums">{selected.size} selected</span>
                  <Button size="sm" variant="ghost-muted" onClick={() => actOnSelected('read')}>
                    <CheckCheck /> Mark as read
                  </Button>
                  <Button size="sm" variant="ghost-muted" onClick={() => actOnSelected('done')}>
                    <CircleCheck /> Clear
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="ghost-muted" disabled={unreadOldest.length === 0} onClick={() => (setCatchingUp(true), open(unreadOldest[0]?.thread))}>
                  <ListChecks />
                  <span className="max-sm:sr-only">Catch up ({unreadOldest.length})</span>
                </Button>
              )
            }
          >
            <h1 className="font-semibold">Activity</h1>
            {catchingUp && <span className="text-xs text-muted-foreground">Catching up: j next, u keep unread, Esc stops</span>}
          </Header>
          <div role="tablist" className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border px-4 py-2.5 md:px-5">
            <Checkbox aria-label="Select all" checked={isAll} onCheckedChange={() => setSelected(isAll ? new Set() : new Set(rows.map((item) => item.thread)))} className="mr-1" />
            {activityFilters.map(filterButton)}
          </div>
          <div ref={rowsRef} className="min-h-0 flex-1 overflow-y-auto">
            {shownQuery.isPending && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">Reading your activity…</p>}
            {shownQuery.isError && <p className="px-6 py-16 text-center text-[13px] text-destructive">{shownQuery.error.message}</p>}
            {rows.map((item) =>
              item.first === null ? null : (
                <ActivityRow key={item.thread} item={item} first={item.first} shown={item.last ?? item.first} isOpen={item.thread === search.thread} isFocused={item.thread === focused} isSelected={selected.has(item.thread)} isSelecting={selected.size > 0} openRow={openRow} selectRow={toggle} />
              ),
            )}
            {shownQuery.isSuccess && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{list === 'saved' ? 'Save a thread from its menu to keep it here.' : list === 'cleared' ? 'Threads you clear show here until their next post.' : 'Nothing here.'}</p>}
          </div>
        </div>
        {search.thread !== undefined && <OpenThread id={search.thread} onClose={() => (setCatchingUp(false), open(undefined))} />}
      </div>
    </div>
  )
}
