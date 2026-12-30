import { Link, useNavigate } from '@tanstack/react-router'
import { Bell, BellOff, CheckCheck } from 'lucide-react'
import { useState } from 'react'
import { unreadCount } from '../../../shared/activity.js'
import { Asking } from '../../components/asked.js'
import { MarkAllRead } from '../../components/mark-all-read.js'
import { usePauseItem } from '../../components/notification-settings.js'
import { ContextMenu, type Action } from '../../components/ui/context-menu.js'
import { useActivity } from '../../data/inbox.js'
import { cn } from '../../lib/utils.js'

export function ActivityLink({ isHere, onNavigate }: { readonly isHere: boolean; readonly onNavigate: () => void }) {
  const activity = useActivity()
  const count = unreadCount(activity.data ?? [])
  const [isAsking, setAsking] = useState(false)
  const navigate = useNavigate()
  const pause = usePauseItem()
  const items: Action[] = [
    { label: 'Mark all as read', shortcut: '⇧Esc', icon: <CheckCheck />, isDisabled: count === 0, onSelect: () => setAsking(true) },
    pause.item,
    null,
    { label: 'Open Activity', icon: <Bell />, onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { view: 'activity' } })) },
  ]
  return (
    <>
      <ContextMenu items={items}>
        <Link to="/board" search={{ view: 'activity' }} onClick={onNavigate} className={cn('mb-3 flex items-center gap-2 rounded-control px-2.5 py-1 text-muted-foreground hover:bg-accent hover:text-foreground', isHere && 'bg-accent !text-foreground')}>
          {pause.paused === null ? <Bell className="size-3.5 shrink-0" /> : <BellOff className="size-3.5 shrink-0" aria-label="Notifications paused" />}
          <span className={cn('flex-1', count > 0 && 'font-semibold text-foreground')}>Activity</span>
          {pause.paused !== null && <span className="text-[11px] text-muted-foreground">Paused</span>}
          {count > 0 && <span aria-label={`${count} unread`} className="rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white tabular-nums">{count}</span>}
        </Link>
      </ContextMenu>
      <Asking>{isAsking && <MarkAllRead onDone={() => setAsking(false)} />}</Asking>
    </>
  )
}
