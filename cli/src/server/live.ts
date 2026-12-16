import { sessionSchema, type ServerEvent, type Session } from '../shared/schemas.js'
import type { Subscription } from '@cmodjs/core/utils/subscription.js'
import { connection, providerHere } from './cmod.js'
import { forgetMods } from './mods.js'

type Listener = (event: ServerEvent) => void

const listeners = new Set<Listener>()

const sessions = new Map<string, Session>()

let isSynced = false

let synced: () => void = () => undefined

const firstSync = new Promise<void>((resolve) => {
  synced = resolve
})

export function tell(event: ServerEvent): void {
  for (const listener of listeners) listener(event)
}

export function hear(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export async function liveSessions(): Promise<Session[]> {
  await firstSync
  return [...sessions.values()]
}

const sessionParts = ['running', 'status', 'title', 'metadata', 'deleted', 'visit', 'goal', 'tasks', 'release']

type SessionChange = { readonly session: string; readonly part: string; readonly data?: unknown; readonly status?: Record<string, unknown> }

type UiEvent = { readonly session: string; readonly part?: string; readonly mod?: string; readonly id?: string; readonly title?: string; readonly text?: string; readonly isAsked?: boolean }

function applySession(change: SessionChange): void {
  if (change.part === 'deleted' || (change.part === 'running' && change.data === undefined)) {
    sessions.delete(change.session)
    return
  }
  if (change.data !== undefined) {
    const parsed = sessionSchema.safeParse(change.data)
    if (!parsed.success) {
      console.error(`cmod-web-ui skips session ${change.session}, whose shape it does not read: ${parsed.error.message}`)
      return
    }
    if (!parsed.data.isRunning) sessions.delete(parsed.data.id)
    else sessions.set(parsed.data.id, parsed.data)
    return
  }
  const known = sessions.get(change.session)
  if (known !== undefined && change.status !== undefined) {
    const next: Record<string, unknown> = { ...known }
    for (const key of ['process', 'waitingFor', 'contextPercent', 'lastTurn', 'openCall']) next[key] = change.status[key]
    sessions.set(change.session, sessionSchema.parse(next))
  }
}

export async function follow(): Promise<void> {
  const cmod = await connection()
  cmod.listen(
    'cmod/Sessions',
    'Change',
    (payload) => {
      applySession(payload as SessionChange)
      if (isSynced) tell({ type: 'sessions' })
    },
    {
      matcher: { part: sessionParts },
      initial: { running: true, everyProject: true },
      onMissed: () => {
        sessions.clear()
        isSynced = false
      },
      onSynced: () => {
        isSynced = true
        synced()
        tell({ type: 'sessions' })
      },
    },
  )
  cmod.listen('cmod/Sessions', 'Change', (payload) => tell({ type: 'messages', session: (payload as SessionChange).session }), { matcher: { part: 'messages' } })
  for (const kind of ['Change', 'Redraw', 'Open', 'Close'] as const) {
    cmod.listen('cmod/UI', kind, (payload) => {
      const { session, part, mod, id, isAsked } = payload as UiEvent
      tell({ type: 'ui', kind, place: session, ...(part === undefined ? {} : { part }), ...(mod === undefined ? {} : { mod }), ...(id === undefined ? {} : { id }), ...(isAsked === true ? { isAsked } : {}) })
    })
  }
  cmod.listen('cmod/UI', 'Notify', (payload) => {
    const { session, title, text } = payload as UiEvent
    tell({ type: 'notify', place: session, title: title ?? '', text: text ?? '' })
  })
  cmod.listen('cmod/Store', 'Change', () => {
    forgetMods()
    tell({ type: 'mods' })
  })
  cmod.listen('cmod/Providers', 'Change', (payload) => {
    forgetMods()
    tell({ type: 'mods' })
    const changed = followedHere[(payload as { readonly interface?: string }).interface ?? '']
    if (changed !== undefined) void followHere((payload as { readonly interface: string }).interface, changed)
  })
  await Promise.all(Object.entries(followedHere).map(([name, event]) => followHere(name, event)))
}

const followed = new Map<string, Subscription>()

async function followHere(name: string, event: ServerEvent): Promise<void> {
  followed.get(name)?.remove()
  followed.delete(name)
  const provider = await providerHere(name).catch((error: unknown) => {
    console.error(`cmod-web-ui follows no ${name} changes: ${error instanceof Error ? error.message : String(error)}`)
    return undefined
  })
  const onChange = provider?.['onChange']
  if (typeof onChange !== 'function') return
  followed.set(name, (onChange as (listener: () => void) => Subscription)(() => tell(event)))
  tell(event)
}

const followedHere: Readonly<Record<string, ServerEvent>> = { 'anyhost/Machines': { type: 'machines' }, 'oneclaude/Pool': { type: 'usage' }, 'roles/Roles': { type: 'roles' } }
