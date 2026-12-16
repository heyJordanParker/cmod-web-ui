import { serverEventSchema, type ServerEvent } from '../../shared/schemas.js'
import { queryClient } from './query.js'

type Opener = (event: Extract<ServerEvent, { type: 'ui' }>) => void

const openers = new Set<Opener>()

export function onOpen(opener: Opener): () => void {
  openers.add(opener)
  return () => openers.delete(opener)
}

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
    case 'ui':
      if (event.part === 'resources') void queryClient.invalidateQueries({ queryKey: ['resource', event.place] })
      else if (event.kind === 'Redraw') void queryClient.invalidateQueries({ queryKey: ['drawing', event.place, event.mod, event.id] })
      else void queryClient.invalidateQueries({ queryKey: ['parts', event.place] })
      if (event.kind === 'Open') for (const opener of openers) opener(event)
      if (event.place.startsWith('computer:')) void queryClient.invalidateQueries({ queryKey: ['computer'] })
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
    case 'modes':
      void queryClient.invalidateQueries({ queryKey: ['modes'] })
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
