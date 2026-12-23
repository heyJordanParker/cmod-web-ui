import { useEffect, useState } from 'react'
import { activityCounts } from '../../shared/activity.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { inboxAct, readEverything } from '../lib/thread-acts.js'
import { ConfirmDialog } from './channel-actions.js'

export function MarkAllRead({ onDone }: { readonly onDone: () => void }) {
  const activity = useShown(queries.activity())
  const count = activityCounts(activity.data ?? []).unread
  return <ConfirmDialog title={`Mark ${count} ${count === 1 ? 'thread' : 'threads'} as read?`} description="Every unread thread on the Board becomes read, on every machine." action="Mark all as read" onDone={(isConfirmed) => (onDone(), isConfirmed && void readEverything().catch(() => undefined))} />
}

export function useMarkAllReadKey(): readonly [boolean, (isAsking: boolean) => void] {
  const [isAsking, setAsking] = useState(false)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && event.shiftKey && !(event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable=true]') !== null)) (event.preventDefault(), setAsking(true))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return [isAsking, setAsking]
}

export function useMarkChannelRead(channel: string | undefined) {
  const marks = useShown(queries.readMarks())
  const unread = (marks.data ?? []).filter((mark) => mark.channel === channel && mark.unread > 0).map((mark) => mark.thread)
  return { count: unread.length, mark: () => void Promise.allSettled(unread.map((thread) => inboxAct(thread, 'read'))) }
}
