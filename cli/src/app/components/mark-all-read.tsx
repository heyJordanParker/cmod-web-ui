import { readAgain } from '../lib/lists.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { activityCounts } from '../../shared/activity.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { inboxAct } from '../lib/thread-acts.js'
import { ConfirmDialog } from './channel-actions.js'

const refresh = () => readAgain(['board', 'inbox'])

export function MarkAllRead({ onDone }: { readonly onDone: () => void }) {
  const activity = useQuery(queries.activity())
  const count = activityCounts(activity.data ?? []).unread
  const readAll = useMutation({ mutationFn: () => read(api.board.inbox['read-all'].$post()), onSettled: refresh })
  return <ConfirmDialog title={`Mark ${count} ${count === 1 ? 'thread' : 'threads'} as read?`} description="Every unread thread on the Board becomes read, on every machine." action="Mark all as read" onDone={(isConfirmed) => (onDone(), isConfirmed && readAll.mutate())} />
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
  const marks = useQuery(queries.readMarks())
  const unread = (marks.data ?? []).filter((mark) => mark.channel === channel && mark.unread > 0).map((mark) => mark.thread)
  const marking = useMutation({ mutationFn: () => Promise.all(unread.map((thread) => inboxAct(thread, 'read'))), onSettled: refresh })
  return { count: unread.length, mark: () => unread.length > 0 && marking.mutate() }
}
