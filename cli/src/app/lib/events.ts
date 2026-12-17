import { serverEventSchema, type ServerEvent } from '../../shared/schemas.js'
import { queryClient } from './query.js'

type Notifier = (event: Extract<ServerEvent, { type: 'notify' }>) => void

const notifiers = new Set<Notifier>()

export function onNotify(notifier: Notifier): () => void {
  notifiers.add(notifier)
  return () => notifiers.delete(notifier)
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
    case 'inbox':
      void queryClient.invalidateQueries({ queryKey: ['inbox'] })
      void queryClient.invalidateQueries({ queryKey: ['board'] })
      return
    case 'filters':
      void queryClient.invalidateQueries({ queryKey: ['filters'] })
      return
    case 'board':
      void queryClient.invalidateQueries({ queryKey: ['board'] })
      return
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
    if (connection === 'lost') void queryClient.invalidateQueries()
    setConnection('live')
  }
  source.onerror = () => setConnection('lost')
  source.onmessage = (message) => {
    const parsed = serverEventSchema.safeParse(JSON.parse(message.data as string))
    if (parsed.success) apply(parsed.data)
  }
}
