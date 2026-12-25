import { serverEventSchema, type ServerEvent } from '../../shared/schemas.js'
import { pullDrafts } from './drafts.js'
import { checkLists, readAgain, takeChange, takeNumber } from './lists.js'
import { statusesAfter } from '../../shared/statuses.js'
import { queries, queryClient } from './query.js'
import { takePosted } from './send.js'
import { followStream } from './stream.js'
import { changeTyping } from './typing.js'
import { noticeTooOld } from '../components/notice.js'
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
    case 'rows':
      takeChange(event)
      return
    case 'number':
      takeNumber(event)
      return
    case 'posted':
      takePosted(event)
      return
    case 'held':
      checkLists(event.at)
      return
    case 'sessions':
      void readAgain(['sessions'])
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
    case 'skills':
      void queryClient.invalidateQueries({ queryKey: ['skills'] })
      return
    case 'agents':
      return
    case 'status':
      changeStatus(event)
      return
    case 'typing':
      changeTyping(event)
      return
    case 'keyValue':
      void queryClient.invalidateQueries({ queryKey: ['sidebar'] })
      void queryClient.invalidateQueries({ queryKey: ['picks'] })
      void pullDrafts()
      return
    case 'board': {
      const { channel, thread } = event
      if (event.event === 'item.woke' && event.reader === 'person' && thread !== undefined) for (const listener of wokenListeners) listener(thread)
      if (event.event === 'inbox.changed' && thread !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ['board', 'thread', thread] })
        void readAgain(['board', 'inbox'])
        return
      }
      if (channel === undefined || thread === undefined) {
        if (event.event !== 'label.changed') void readAgain(event.event.startsWith('item.') ? ['board', 'inbox'] : ['board'])
        return
      }
      if (event.event === 'message.edited' || event.event === 'message.deleted') void queryClient.invalidateQueries({ queryKey: ['post'] })
      void queryClient.invalidateQueries({ queryKey: ['board', 'thread', thread] })
      void readAgain(['board', 'inbox'])
      void queryClient.invalidateQueries({ queryKey: ['board', 'project'], predicate: ({ queryKey }) => queryKey[3] === channel })
      return
    }
    case 'names':
      void queryClient.invalidateQueries({ queryKey: ['names'] })
      return
    case 'looks':
      void queryClient.invalidateQueries({ queryKey: ['looks'] })
      return
    case 'artifact':
      void queryClient.invalidateQueries({ queryKey: ['artifact', event.id] })
      return
    case 'mods':
      void queryClient.invalidateQueries({ queryKey: ['meta'] })
      void queryClient.invalidateQueries({ queryKey: ['computer'] })
      void queryClient.invalidateQueries({ queryKey: ['log'] })
      return
  }
}

let liveSince = Infinity

/** Whether every status since this read has reached the page. */
export const holdsStatuses = (readAt: number): boolean => readAt > liveSince

function changeStatus({ thread, actor, status, at }: Extract<ServerEvent, { type: 'status' }>): void {
  const { queryKey } = queries.thread(thread)
  const state = queryClient.getQueryState(queryKey)
  if (state?.data === undefined) return
  queryClient.setQueryData(queryKey, (held) => (held === undefined ? undefined : { ...held, statuses: statusesAfter(held.statuses, actor, status, at) as typeof held.statuses }), { updatedAt: state.dataUpdatedAt })
  if (state.isInvalidated) void queryClient.invalidateQueries({ queryKey, refetchType: 'none' })
}

/** Asks the server again now, when the page waits to. */
export let reconnect = (): void => undefined

export function followEvents(): void {
  reconnect = followStream('/api/events', {
    onOpen: () => {
      void checkVersion()
      if (connection === 'lost') void readAgain([])
      liveSince = Date.now()
      setConnection('live')
    },
    onLost: () => {
      liveSince = Infinity
      setConnection('lost')
    },
    onMessage: (data) => {
      const parsed = serverEventSchema.safeParse(JSON.parse(data))
      if (parsed.success) return apply(parsed.data)
      console.error(`cmod-web-ui could not read an event of the server: ${parsed.error.message}`)
      void checkVersion().then((isBehind) => isBehind && noticeTooOld())
    },
  })
}
