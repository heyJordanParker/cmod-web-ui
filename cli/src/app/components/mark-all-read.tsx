import { useEffect, useState } from 'react'
import { unreadCount } from '../../shared/activity.js'
import { inboxAct, readEverything } from '../lib/thread-acts.js'
import { ConfirmDialog } from './channel-actions.js'
import { useActivity, useReadMarks } from '../data/inbox.js'

export function MarkAllRead({ onDone }: { readonly onDone: () => void }) {
  const activity = useActivity()
  const count = unreadCount(activity.data ?? [])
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
  const marks = useReadMarks()
  const unread = (marks.data ?? []).filter((mark) => mark.channel === channel && mark.unread > 0).map((mark) => mark.thread)
  return { count: unread.length, mark: () => void Promise.allSettled(unread.map((thread) => inboxAct(thread, 'read'))) }
}
