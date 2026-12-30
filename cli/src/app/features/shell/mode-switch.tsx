import { useNavigate } from '@tanstack/react-router'
import { Bot, MessagesSquare } from 'lucide-react'
import { useEffect } from 'react'
import { unreadCount } from '../../../shared/activity.js'
import { Asking } from '../../components/asked.js'
import { MarkAllRead, useMarkAllReadKey } from '../../components/mark-all-read.js'
import { useActivity } from '../../data/inbox.js'
import { cn } from '../../lib/utils.js'
import { lastPages, setMode, type Mode } from './mode.js'

const tab = 'flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground'

export function ModeSwitch({ mode, onNavigate }: { readonly mode: Mode; readonly onNavigate: () => void }) {
  const navigate = useNavigate()
  useMentionsBadge()
  const [isAsking, setAsking] = useMarkAllReadKey()
  const go = (to: Mode) => {
    setMode(to)
    const page = lastPages()[to]
    void navigate({ href: to === 'agents' && page.startsWith('/board') ? '/' : page })
    onNavigate()
  }
  return (
    <div role="tablist" className="mb-2 flex gap-0.5 rounded-control bg-accent/60 p-0.5">
      <button type="button" role="tab" aria-selected={mode === 'agents'} onClick={() => go('agents')} className={cn(tab, mode === 'agents' && 'bg-card text-foreground shadow-sm')}>
        <Bot className="size-3.5" /> Agents
      </button>
      <button type="button" role="tab" aria-selected={mode === 'board'} onClick={() => go('board')} className={cn(tab, mode === 'board' && 'bg-card text-foreground shadow-sm')}>
        <MessagesSquare className="size-3.5" /> Board
      </button>
      <Asking>{isAsking && <MarkAllRead onDone={() => setAsking(false)} />}</Asking>
    </div>
  )
}

function useMentionsBadge(): void {
  const activity = useActivity()
  const count = unreadCount(activity.data ?? [])
  useEffect(() => {
    document.title = count > 0 ? `(${count}) cmod` : 'cmod'
    void (count > 0 ? navigator.setAppBadge?.(count) : navigator.clearAppBadge?.())?.catch(() => undefined)
  }, [count])
}
