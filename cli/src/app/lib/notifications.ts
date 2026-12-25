import { channelLabel } from '../../shared/direct.js'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { rowsOf, type Group } from '../../shared/rows.js'
import { router } from '../router.js'
import { isPaused } from '../components/notification-settings.js'
import { onNotify, onReminder } from './events.js'
import { queries, queryClient } from './query.js'
import { plainOf, titleOf } from './text.js'

type Permission = NotificationPermission | 'unsupported'

const listeners = new Set<() => void>()

const permissionOf = (): Permission => ('Notification' in window ? Notification.permission : 'unsupported')

export const notificationState = {
  get: permissionOf,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

export async function allowNotifications(): Promise<void> {
  if (!('Notification' in window)) return
  await Notification.requestPermission()
  for (const listener of listeners) listener()
}

const isPausedNow = () => isPaused(queryClient.getQueryData(queries.inboxSettings().queryKey)?.paused)

function show(title: string, body: string, to?: string) {
  if (permissionOf() !== 'granted' || isPausedNow()) return
  const notification = new Notification(title, { body, tag: to ?? title })
  notification.onclick = () => {
    window.focus()
    if (to !== undefined) void router.navigate({ href: to })
    notification.close()
  }
}

export function useNotifications(): void {
  const sessions = useQuery(queries.sessions())
  const groups = useRef<Map<string, Group> | undefined>(undefined)
  useEffect(() => {
    if (sessions.data === undefined) return
    const rows = rowsOf(sessions.data)
    const before = groups.current
    groups.current = new Map(rows.map((row) => [row.session.id, row.group]))
    if (before === undefined) return
    for (const row of rows) if (row.group === 'needs' && before.get(row.session.id) !== 'needs') show(`${plainOf(row.session.title, [])} needs you`, row.reason, `/sessions/${row.session.id}`)
  }, [sessions.data])
  useEffect(
    () =>
      onReminder((thread) =>
        void queryClient.fetchQuery(queries.thread(thread)).then(({ message }) => show(`Reminder: ${channelLabel(message.channel)}`, titleOf(message.text, queryClient.getQueryData(queries.sessions().queryKey) ?? [], message.references), `/board?thread=${encodeURIComponent(thread)}`)),
      ),
    [],
  )
  useEffect(() => onNotify((event) => show(event.title, event.text, event.place.startsWith('computer:') ? undefined : `/sessions/${event.place}`)), [])
}
