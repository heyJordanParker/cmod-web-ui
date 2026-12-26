import { noticeWorkers, readLooksAgain } from './looks.js'
import { followSkills, forgetSkills, noticeFolders } from './skills.js'
import { readFileNames } from './search.js'
import { followHistory, noticeSessions } from './workers.js'
import { z } from 'zod'
import { sessionSchema, type ServerEvent, type Session } from '../shared/schemas.js'
import type { Subscription } from '@cmodjs/core/utils/subscription.js'
import { cmodStore, connection, providerHere } from './cmod.js'
import { deviceSessions, followDevices } from './devices.js'
import { forgetMods } from './mods.js'
import { followAgents } from './agents.js'
import { forgetNames } from './names.js'
import { forgetMarks } from './marks.js'
import { boardMessageSchema, type BoardMessage, type BoardThread, type BoardThreads } from '../shared/board.js'
import { filterOf, isThreadsList, threadList } from '../shared/changes.js'
import { changePost } from './posts.js'
import { changeTitle } from './titles.js'
import { statusesAfter } from '../shared/statuses.js'
import { listedAfter } from '../shared/listed.js'
import { channels, isDynamic } from './channels.js'
import { accountNow } from './account.js'
import { changed, changeHeld, heldLists, sendChanges } from './held.js'

type Listener = (event: ServerEvent) => void

/** Each open page, with the account that reads it. */
const listeners = new Map<Listener, string>()

const sessions = new Map<string, Session>()

let isSynced = false

let synced: () => void = () => undefined

const firstSync = new Promise<void>((resolve) => {
  synced = resolve
})

/** Tells every page, or the pages of one account. */
export function tell(event: ServerEvent, account?: string): void {
  if (event.type === 'agents') return changed((list) => list === 'agents')
  if (event.type === 'sessions') changed((list) => list === 'sessions' || list === 'agents')
  for (const [listener, of] of listeners) if (account === undefined || of === account) listener(event)
}

sendChanges(
  tell,
  (account) => [...listeners.values()].includes(account),
)

const statusChangeSchema = z.object({ createdAt: z.string(), payload: z.object({ thread: z.string(), actor: z.string(), status: z.literal('thinking').nullable() }) })

const typingSchema = z.object({ payload: z.object({ thread: z.string() }), actor: z.object({ id: z.string(), name: z.string() }) })

const reader = 'person'

const readChannels = () => channels().catch((error: unknown) => console.error(`cmod-web-ui read no channels: ${error instanceof Error ? error.message : String(error)}`))

const inboxOnly = /^(?:item|inbox|label|channel\.level|channel\.followed)\b/

/** Brings the lists of the Board up to date after one of its events. */
function changeLists(event: string, message: BoardMessage | undefined): void {
  if (event.startsWith('channel.')) void readChannels()
  changed((list) => list === 'activity' || list === 'marks')
  if (event === 'label.changed' || (message === undefined && inboxOnly.test(event))) return
  const isReadAgain = (list: string) => message === undefined || filterOf(list).labels.length > 0 || filterOf(list).channels.some(isDynamic)
  changed((list) => isThreadsList(list) && isReadAgain(list))
  if (message !== undefined) for (const list of heldLists()) if (isThreadsList(list) && !isReadAgain(list)) changeHeld(list, (now) => listedAfter(now as BoardThreads, filterOf(list).channels, event, message))
}

export function hear(listener: Listener): () => void {
  listeners.set(listener, accountNow())
  return () => listeners.delete(listener)
}

export async function liveSessions(): Promise<Session[]> {
  await firstSync
  const elsewhere = deviceSessions()
  const moved = new Set(elsewhere.map((session) => session.id))
  const live = [...[...sessions.values()].filter((session) => !moved.has(session.id)), ...elsewhere]
  await noticeSessions(live)
  noticeFolders(live.map((session) => `${session.device?.id ?? ''}\n${session.project || session.cwd}`))
  noticeWorkers(live)
  return live
}

/** Shows a visit in the list before its event comes, so the read after the write holds it. */
export function noteVisit(id: string, at: string): void {
  const session = sessions.get(id)
  if (session !== undefined) sessions.set(id, { ...session, visitedAt: at })
}

const sessionParts = ['running', 'status', 'title', 'metadata', 'deleted', 'visit', 'goal', 'tasks', 'release']

type SessionChange = { readonly session: string; readonly part: string; readonly data?: unknown; readonly status?: Record<string, unknown> }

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
        void noticeSessions([...sessions.values()])
        synced()
        tell({ type: 'sessions' })
      },
    },
  )
  cmod.listen('cmod/Sessions', 'Change', (payload) => tell({ type: 'messages', session: (payload as SessionChange).session }), { matcher: { part: 'messages' } })
  cmod.listen('cmod/Sessions', 'Change', (payload) => tell({ type: 'mail', session: (payload as SessionChange).session }), { matcher: { part: 'mail' } })
  cmod.listen('cmod/UI', 'Notify', (payload) => {
    const { session, title, text } = payload as { readonly session: string; readonly title?: string; readonly text?: string }
    tell({ type: 'notify', place: session, title: title ?? '', text: text ?? '' })
  })
  cmod.listen('cmod/Board', 'Event', (payload) => {
    const { type, message, payload: woke } = payload as { readonly type: string; readonly message?: { readonly id?: string; readonly channel?: string; readonly thread?: string }; readonly payload?: { readonly thread?: string; readonly reader?: string; readonly key?: unknown; readonly kind?: string } }
    if (type.startsWith('artifact.')) {
      const about = (payload as { readonly payload?: { readonly id?: unknown; readonly answer?: { readonly artifact?: unknown } } }).payload
      const id = about?.answer?.artifact ?? about?.id
      if (typeof id === 'string') tell({ type: 'artifact', id })
      // An answer given on a post changes that post's thread too.
      if (type !== 'artifact.answered' || message === undefined) return
    }
    if (type === 'label.changed' && woke?.kind === 'name') return forgetNames(() => tell({ type: 'names' }))
    if (type === 'thread.status') {
      const status = statusChangeSchema.safeParse(payload)
      if (status.success) {
        const { thread, actor, status: does } = status.data.payload
        changeHeld(threadList(thread), (now) => ({ ...(now as BoardThread), statuses: statusesAfter((now as BoardThread).statuses, actor, does, status.data.createdAt) }))
      }
      else console.error(`cmod-web-ui skips a thread status it does not read: ${status.error.message}`)
      return
    }
    if (type === 'user.typing') {
      const typed = typingSchema.safeParse(payload)
      if (!typed.success) console.error(`cmod-web-ui skips a typing event it does not read: ${typed.error.message}`)
      else if (typed.data.actor.id !== reader) tell({ type: 'typing', thread: typed.data.payload.thread, actor: typed.data.actor.id, name: typed.data.actor.name })
      return
    }
    // An agent that reads its own inbox changes nothing this app shows, and agents do so all day.
    if (type === 'inbox.changed' && woke?.reader !== undefined && woke.reader !== reader) return
    const thread = message?.thread ?? woke?.thread
    const changedMessage = message === undefined ? undefined : boardMessageSchema.safeParse(message).data
    if (changedMessage !== undefined) {
      changePost(changedMessage)
      changeTitle(changedMessage)
      const { version } = changedMessage
      if (type === 'message.posted' && changedMessage.by.actor === reader && typeof woke?.key === 'string' && typeof version === 'number') tell({ type: 'posted', key: woke.key, id: changedMessage.id, version })
      if (type === 'message.posted' && changedMessage.by.actor !== reader) tell({ type: 'typing', thread: changedMessage.thread, actor: changedMessage.by.actor, name: null })
    }
    if (thread !== undefined) {
      forgetMarks(thread)
      changed((list) => list === threadList(thread))
    }
    changeLists(type, changedMessage)
    tell({ type: 'board', event: type, ...(message?.channel === undefined ? {} : { channel: message.channel }), ...(thread === undefined ? {} : { thread }), ...(woke?.reader === undefined ? {} : { reader: woke.reader }) })
  })
  cmod.listen('cmod/Store', 'Change', () => {
    forgetMods()
    tell({ type: 'mods' })
  })
  cmod.listen('cmod/Providers', 'Change', (payload) => {
    forgetMods()
    tell({ type: 'mods' })
    const name = (payload as { readonly interface?: string }).interface ?? ''
    const changed = followedHere[name]
    if (changed !== undefined) void followHere(name, changed)
    if (name === 'cmod/Sessions') void followAllDevices()
    if (name === 'cmod/Agents') void followAllSkills()
    if (name.startsWith('anyhost/')) void followAgents(tell)
  })
  void followAgents(tell)
  void readChannels()
  readFileNames()
  void followHistory(`${cmodStore}/../cmod-web-ui/sessions.json`, forgetSkills)
  await Promise.all([...Object.entries(followedHere).map(([name, event]) => followHere(name, event)), followAllDevices(), followAllSkills()])
}

const followAllDevices = () => followDevices(tell).catch((error: unknown) => console.error(`cmod-web-ui follows no other device's sessions: ${error instanceof Error ? error.message : String(error)}`))

const agentsChanged = () => {
  tell({ type: 'skills' })
  readLooksAgain(() => tell({ type: 'looks' }))
}

const followAllSkills = () => followSkills(agentsChanged).catch((error: unknown) => console.error(`cmod-web-ui follows no change of Skills: ${error instanceof Error ? error.message : String(error)}`))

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

const followedHere: Readonly<Record<string, ServerEvent>> = { 'anyhost/Machines': { type: 'machines' }, 'oneclaude/Pool': { type: 'usage' }, 'anyhost/KeyValue': { type: 'keyValue' } }
