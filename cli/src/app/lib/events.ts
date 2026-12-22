import { serverEventSchema, type ServerEvent } from '../../shared/schemas.js'
import { pullDrafts } from './drafts.js'
import { queryClient } from './query.js'
import { isSending } from './send.js'
import { checkVersion } from './version.js'

type Notifier = (event: Extract<ServerEvent, { type: 'notify' }>) => void

const notifiers = new Set<Notifier>()

export function onNotify(notifier: Notifier): () => void {
  notifiers.add(notifier)
  return () => notifiers.delete(notifier)
}

type Woken = (thread: string) => void

const wokenListeners = new Set<Woken>()

export function onReminder(listener: Woken): () => void {
  wokenListeners.add(listener)
  return () => wokenListeners.delete(listener)
}

export type Connection = 'connecting' | 'live' | 'lost'

const connectionListeners = new Set<(state: Connection) => void>()

let connection: Connection = 'connecting'

export const connectionState = () => connection

export function onConnection(listener: (state: Connection) => void): () => void {
  connectionListeners.add(listener)
  return () => connectionListeners.delete(listener)
}

function setConnection(state: Connection) {
  connection = state
  for (const listener of connectionListeners) listener(state)
}

function apply(event: ServerEvent) {
  switch (event.type) {
    case 'sessions':
      void queryClient.invalidateQueries({ queryKey: ['sessions'] })
      return
    case 'messages':
      void queryClient.invalidateQueries({ queryKey: ['messages', event.session] })
      void queryClient.invalidateQueries({ queryKey: ['history', event.session] })
      return
    case 'mail':
      void queryClient.invalidateQueries({ queryKey: ['mail', event.session] })
      return
    case 'notify':
      for (const notifier of notifiers) notifier(event)
      return
    case 'machines':
      void queryClient.invalidateQueries({ queryKey: ['machines'] })
      return
    case 'usage':
      void queryClient.invalidateQueries({ queryKey: ['usage'] })
      return
    case 'roles':
      void queryClient.invalidateQueries({ queryKey: ['role'] })
      return
    case 'skills':
      void queryClient.invalidateQueries({ queryKey: ['skills'] })
      return
    case 'agents':
      void queryClient.invalidateQueries({ queryKey: ['sessions', 'agents'] })
      return
    case 'keyValue':
      void queryClient.invalidateQueries({ queryKey: ['sidebar'] })
      void queryClient.invalidateQueries({ queryKey: ['picks'] })
      pullDrafts()
      return
    case 'board': {
      const { channel, thread } = event
      if (event.event === 'item.woke' && event.reader === 'person' && thread !== undefined) for (const listener of wokenListeners) listener(thread)
      if (event.event === 'user.typing') return
      if (event.event === 'thread.status' && thread !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ['board', 'thread', thread] })
        void queryClient.invalidateQueries({ queryKey: ['board', 'threads'] })
        return
      }
      if (channel === undefined || thread === undefined) {
        void queryClient.invalidateQueries({ queryKey: ['board'] })
        return
      }
      if (!isSending(thread)) void queryClient.invalidateQueries({ queryKey: ['board', 'thread', thread] })
      void queryClient.invalidateQueries({ queryKey: ['board', 'inbox'] })
      void queryClient.invalidateQueries({ queryKey: ['board', 'project'], predicate: ({ queryKey }) => queryKey[3] === channel })
      const dynamic = new Set((queryClient.getQueryData<readonly { readonly channel: string; readonly rules?: unknown }[]>(['board', 'channels']) ?? []).filter((each) => each.rules !== undefined).map((each) => each.channel))
      void queryClient.invalidateQueries({
        queryKey: ['board', 'threads'],
        predicate: ({ queryKey }) => {
          const [, , channels, labels] = queryKey as readonly [string, string, readonly string[], readonly string[]]
          return !isSending(channel) && (channels.length === 0 || labels.length > 0 || channels.some((each) => each === channel || dynamic.has(each)))
        },
      })
      return
    }
    case 'mods':
      void queryClient.invalidateQueries({ queryKey: ['meta'] })
      void queryClient.invalidateQueries({ queryKey: ['computer'] })
      void queryClient.invalidateQueries({ queryKey: ['log'] })
      return
  }
}

export function followEvents(): void {
  const source = new EventSource('/api/events')
  source.onopen = () => {
    checkVersion()
    if (connection === 'lost') void queryClient.invalidateQueries()
    setConnection('live')
  }
  source.onerror = () => setConnection('lost')
  source.onmessage = (message) => {
    const parsed = serverEventSchema.safeParse(JSON.parse(message.data as string))
    if (parsed.success) apply(parsed.data)
  }
}
