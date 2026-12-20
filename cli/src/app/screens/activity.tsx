import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlarmClock, BellOff, CheckCheck, CircleCheck, CircleDot, Circle, Ellipsis } from 'lucide-react'
import { useState } from 'react'
import { activityCounts, activityRows, isMention, type ActivityTab } from '../../shared/activity.js'
import type { ActivityItem, BoardMessage } from '../../shared/board.js'
import { plainReferences } from '../../shared/mentions.js'
import { ConfirmDialog } from '../components/channel-actions.js'
import { useMentionables } from '../components/mention.js'
import { Header } from '../components/shell.js'
import { Button } from '../components/ui/button.js'
import { ContextMenu, MenuActions, type Action } from '../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../components/ui/menu.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { titleOf, withoutFrontMatter } from '../lib/text.js'
import { ago } from '../lib/time.js'
import { cn } from '../lib/utils.js'
import { boardRoute } from '../router.js'
import { Avatar, OpenThread, reminders, useAuthor, useMark } from './board.js'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['board', 'inbox'] })

const reasonNames: Readonly<Record<string, string>> = { mention: 'Mentioned you', task: 'Your task', thread: 'Following', channel: 'In your channels' }

const reasonOf = (item: ActivityItem) => ['mention', 'task', 'thread', 'channel'].find((reason) => item.reasons.includes(reason)) ?? ''

function useActivityItems(item: ActivityItem): Action[] {
  const mark = useMark(item.thread)
  const act = useMutation({
    mutationFn: (does: 'done' | 'unfollow') => read(does === 'done' ? api.board.inbox[':id'].done.$post({ param: { id: item.thread } }) : api.board.inbox[':id'].unfollow.$post({ param: { id: item.thread } })),
    onSettled: refresh,
  })
  const remind = useMutation({ mutationFn: (until: string) => read(api.board.inbox[':id'].snooze.$post({ param: { id: item.thread }, json: { until } })), onSettled: refresh })
  return [
    item.unread > 0 ? { label: 'Mark read', icon: <Circle />, onSelect: () => mark.mutate('read') } : { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
    { label: 'Remind me about this', icon: <AlarmClock />, items: reminders.map((each) => ({ label: each.label, onSelect: () => remind.mutate(each.at().toISOString()) })) },
    { label: 'Done', icon: <CircleCheck />, onSelect: () => act.mutate('done') },
    null,
    { label: 'Unfollow thread', icon: <BellOff />, onSelect: () => act.mutate('unfollow') },
  ]
}

function ActivityRow({ item, first, shown, isSelected, onOpen }: { readonly item: ActivityItem; readonly first: BoardMessage; readonly shown: BoardMessage; readonly isSelected: boolean; readonly onOpen: () => void }) {
  const sessions = useMentionables()
  const author = useAuthor(shown)
  const items = useActivityItems(item)
  const isUnread = item.unread > 0
  return (
    <ContextMenu items={items}>
      <div role="button" tabIndex={0} data-thread={item.thread} onClick={(event) => (event.target as HTMLElement).closest('button, a, [role=menu]') === null && onOpen()} className={cn('group relative flex cursor-pointer gap-3 border-b border-border px-4 py-3 md:px-5', isSelected ? 'bg-primary/8' : 'hover:bg-foreground/4')}>
        <span className="mt-0.5 size-9 shrink-0">
          <Avatar message={shown} name={author} size="large" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-baseline gap-2 text-xs text-muted-foreground">
            <span className={cn('shrink-0', isMention(item) && 'font-medium text-primary')}>{reasonNames[reasonOf(item)] ?? ''}</span>
            <span className="truncate">#{first.channel}</span>
            <span className="ml-auto shrink-0 tabular-nums">{ago(item.at)}</span>
          </div>
          <span className={cn('truncate text-[15px]', isUnread ? 'font-bold text-foreground' : 'text-foreground/80')}>{plainReferences(titleOf(first.text), sessions)}</span>
          <span className="line-clamp-2 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground/80">{author}: </span>
            {plainReferences(withoutFrontMatter(shown.text).replace(/\s+/g, ' ').trim(), sessions)}
          </span>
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
}

export function ActivityScreen() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const tab: ActivityTab = search.tab ?? 'mentions'
  const activity = useQuery(queries.activity())
  const items = activity.data ?? []
  const rows = activityRows(items, tab)
  const counts = activityCounts(items)
  const [isAsking, setAsking] = useState(false)
  const readAll = useMutation({ mutationFn: () => read(api.board.inbox['read-all'].$post()), onSettled: refresh })
  const open = (thread: string | undefined) => void navigate({ search: (before) => ({ ...before, thread }) })
  const tabButton = (to: ActivityTab, label: string, count: number) => (
    <button type="button" role="tab" aria-selected={tab === to} onClick={() => void navigate({ search: (before) => ({ ...before, tab: to === 'mentions' ? undefined : to }) })} className={cn('flex items-center gap-1.5 border-b-2 px-1 pb-2 text-[13px]', tab === to ? 'border-foreground font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
      {label}
      {count > 0 && <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', to === 'mentions' ? 'bg-destructive text-white' : 'bg-muted text-muted-foreground')}>{count}</span>}
    </button>
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', search.thread !== undefined && 'max-lg:hidden')}>
          <Header
            actions={
              <Button size="sm" variant="ghost-muted" disabled={counts.unread === 0} onClick={() => setAsking(true)}>
                <CheckCheck />
                <span className="max-sm:sr-only">Mark all read</span>
              </Button>
            }
          >
            <h1 className="font-semibold">Activity</h1>
          </Header>
          <div role="tablist" className="flex shrink-0 gap-4 border-b border-border px-4 pt-3 md:px-5">
            {tabButton('mentions', 'Mentions', counts.mentions)}
            {tabButton('all', 'All', counts.unread)}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {activity.isPending && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">Reading your activity…</p>}
            {activity.isError && <p className="px-6 py-16 text-center text-[13px] text-destructive">{activity.error.message}</p>}
            {rows.map((item) =>
              item.first === null ? null : <ActivityRow key={item.thread} item={item} first={item.first} shown={item.last ?? item.first} isSelected={item.thread === search.thread} onOpen={() => open(item.thread)} />,
            )}
            {activity.isSuccess && rows.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{tab === 'mentions' ? 'Nothing mentions you.' : 'Nothing new.'}</p>}
          </div>
        </div>
        {search.thread !== undefined && <OpenThread id={search.thread} onClose={() => open(undefined)} />}
      </div>
      {isAsking && <ConfirmDialog title={`Mark ${counts.unread} ${counts.unread === 1 ? 'thread' : 'threads'} read?`} description="Every unread thread in Activity becomes read, on every machine." action="Mark all read" onDone={(isConfirmed) => (setAsking(false), isConfirmed && readAll.mutate())} />}
    </div>
  )
}
