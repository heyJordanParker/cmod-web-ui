// Prototype: direct messages kept on this device. No post here reaches the Board or an agent.
import { useSyncExternalStore } from 'react'
import type { BoardMessage } from '../../shared/board.js'
import { numbered } from './number.js'
import { queryClient } from './query.js'

export type Settings = { readonly answers: 'the name turns white' | 'the name turns white, and a row in Activity'; readonly place: 'under Activity' | 'under the channels' }
type Direct = { readonly channel: string; readonly agent: string; readonly name: string; readonly isClosed: boolean; readonly seen: string }
type State = { readonly directs: readonly Direct[]; readonly posts: readonly BoardMessage[]; readonly settings: Settings }

const key = 'cmod-web-ui:prototype-dms'
const self = 'ag_bf5ng32m3ghm'
export const isDirect = (channel: string | undefined): channel is string => channel?.startsWith('dm/') === true
export const channelOf = (agent: string) => `dm/${agent}`

let count = 0
const post = (channel: string, text: string, from: { readonly id: string; readonly name: string } | null, at: string, replyTo: BoardMessage | null = null): BoardMessage => {
  const root = replyTo === null ? null : (replyTo.re ?? replyTo.id)
  const id = root === null ? `th_dm${Date.now().toString(36)}${(count += 1)}` : `${root}-${Date.now().toString(36)}${(count += 1)}`
  return { id, channel, text, re: root, replyTo: replyTo?.id ?? null, thread: root ?? id, labels: {}, reactions: {}, createdAt: at, editedAt: null, deleted: false, attachments: [], author: from === null ? { kind: 'person', handle: 'person', name: 'Jordan' } : { kind: 'agent', handle: from.id, name: from.name }, by: from === null ? { actor: 'person', profile: null } : { actor: `person+${from.id}`, profile: from.id } } as BoardMessage
}

const me = { id: self, name: 'cmod-web-ui' }
const seed = (): State => ({
  directs: [{ channel: channelOf(self), agent: self, name: me.name, isClosed: false, seen: '2026-12-23T10:00:00.000Z' }],
  posts: [
    post(channelOf(self), 'the fukcing activity number is even wrong', null, '2026-12-23T09:24:21.945Z'),
    post(channelOf(self), 'You are right: it still counts threads you just answered. I work on it in @th_kqaymgvhgj27, and I answer here once it is fixed.', me, '2026-12-23T09:31:10.000Z'),
    post(channelOf(self), '> the fukcing activity number is even wrong\n\nIt is fixed in 1.53.1, which is live now. It goes down by one the moment you answer.', me, '2026-12-23T10:33:27.406Z'),
  ],
  settings: { answers: 'the name turns white', place: 'under Activity' },
})

const held = localStorage.getItem(key)
let state: State = held === null ? seed() : (JSON.parse(held) as State)
let thinking: readonly string[] = []
const listeners = new Set<() => void>()
const listed = (channel: string) => {
  const own = state.posts.filter((each) => each.channel === channel)
  return own.filter((each) => each.re === null).map((message) => {
    const replies = own.filter((each) => each.re === message.id)
    return { message, replies: replies.length, last: replies.at(-1) ?? null, statuses: [] }
  })
}
export const directThreads = (channel: string) => numbered({ threads: listed(channel), older: null } as never, 1)
export const isDirectThread = (id: string) => id.startsWith('th_dm')
export const directThread = (id: string) => {
  const root = id.split('-')[0]
  return numbered({ message: state.posts.find((each) => each.id === root)!, replies: state.posts.filter((each) => each.re === root), unread: [], statuses: [] } as never, 1)
}

const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  localStorage.setItem(key, JSON.stringify(state))
  for (const { channel } of state.directs) queryClient.setQueryData(['board', 'threads', [channel], []], directThreads(channel))
  for (const { id } of state.posts.filter((each) => each.re === null)) if (queryClient.getQueryData(['board', 'thread', id]) !== undefined) queryClient.setQueryData(['board', 'thread', id], directThread(id))
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener))
export const useDms = () => useSyncExternalStore(subscribe, () => state)
export const useThinking = () => useSyncExternalStore(subscribe, () => thinking)

const isUnreadPost = (direct: Direct, each: BoardMessage) => each.channel === direct.channel && each.by.actor !== 'person' && each.createdAt > direct.seen
export const unreadDirects = (now: State) => now.directs.filter((direct) => now.posts.some((each) => isUnreadPost(direct, each)))
export const setSettings = (settings: Settings) => set({ settings })
export const startOver = () => (localStorage.removeItem(key), location.assign('/board'))

export function openDirect(agent: { readonly id: string; readonly name: string }): string {
  const channel = channelOf(agent.id)
  const known = state.directs.find((each) => each.channel === channel)
  set({ directs: known === undefined ? [...state.directs, { channel, agent: agent.id, name: agent.name, isClosed: false, seen: new Date().toISOString() }] : state.directs.map((each) => (each === known ? { ...each, isClosed: false } : each)) })
  return channel
}
export const closeDirect = (channel: string) => set({ directs: state.directs.map((each) => (each.channel === channel ? { ...each, isClosed: true } : each)) })
export function markSeen(channel: string): void {
  const direct = state.directs.find((each) => each.channel === channel)
  if (direct !== undefined && state.posts.some((each) => isUnreadPost(direct, each))) set({ directs: state.directs.map((each) => (each === direct ? { ...each, seen: new Date().toISOString() } : each)) })
}

const think = (channel: string, on: boolean) => {
  thinking = on ? [...thinking, channel] : thinking.filter((each) => each !== channel)
  for (const listener of [...listeners]) listener()
}
export function sendDirect(channel: string, text: string, to: string | null = null): BoardMessage {
  const direct = state.directs.find((each) => each.channel === channel)!
  const under = to === null ? null : (state.posts.find((each) => each.id === to) ?? null)
  const sent = post(channel, text, null, new Date().toISOString(), under)
  set({ posts: [...state.posts, sent] })
  setTimeout(() => think(channel, true), 700)
  setTimeout(() => {
    think(channel, false)
    set({
      posts: [...state.posts, post(channel, `This is the prototype, so nothing reached ${direct.name}. Its real answer will stand here, and will link the thread it files, as @th_ehbgmaupoz6x.`, { id: direct.agent, name: direct.name }, new Date().toISOString(), under)],
      directs: state.directs.map((each) => (each.channel === channel ? { ...each, isClosed: false } : each)),
    })
  }, 5000)
  return sent
}
