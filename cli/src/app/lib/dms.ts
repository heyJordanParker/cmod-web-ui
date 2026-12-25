// Prototype: direct messages kept on this device. No post here reaches the Board or an agent.
import { useSyncExternalStore } from 'react'
import type { ActivityItem, BoardMessage } from '../../shared/board.js'
import { numbered } from './number.js'
import { queryClient } from './query.js'

type Direct = { readonly channel: string; readonly agent: string; readonly name: string; readonly isClosed: boolean; readonly isMuted?: boolean; readonly seen: string }
type State = { readonly directs: readonly Direct[]; readonly posts: readonly BoardMessage[]; readonly order: readonly string[]; readonly done: readonly string[]; /** The questions whose agent said that a later message answered them. */ readonly answered: readonly string[] }

const key = 'cmod-web-ui:prototype-dms-4'
const self = 'ag_bf5ng32m3ghm'
export const isDirect = (channel: string | undefined): channel is string => channel?.startsWith('dm/') === true
export const channelOf = (agent: string) => `dm/${agent}`

type Label = 'answer' | 'report' | 'question'

let count = 0
const post = (channel: string, text: string, from: { readonly id: string; readonly name: string } | null, at: string, replyTo: BoardMessage | null = null, label: Label | null = null): BoardMessage => {
  const root = replyTo === null ? null : (replyTo.re ?? replyTo.id)
  const id = root === null ? `th_dm${Date.now().toString(36)}${(count += 1)}` : `${root}-${Date.now().toString(36)}${(count += 1)}`
  const tagged = label === null ? { text } : { text: `@[person]\n\n${text}`, references: [{ kind: 'person', id: 'person', start: 0, end: 9, label: 'Jordan' }] }
  return { id, channel, ...tagged, re: root, replyTo: replyTo?.id ?? null, thread: root ?? id, labels: label === null ? {} : { [label]: 'hashtag' }, reactions: {}, createdAt: at, editedAt: null, deleted: false, attachments: [], author: from === null ? { kind: 'person', handle: 'person', name: 'Jordan' } : { kind: 'agent', handle: from.id, name: from.name }, by: from === null ? { actor: 'person', profile: null } : { actor: `person+${from.id}`, profile: from.id } } as BoardMessage
}

const me = { id: self, name: 'cmod-web-ui' }
const seed = (): State => ({
  directs: [{ channel: channelOf(self), agent: self, name: me.name, isClosed: false, seen: '2026-12-25T13:58:30.000Z' }],
  posts: [
    post(channelOf(self), 'the fukcing activity number is even wrong', null, '2026-12-23T09:24:21.945Z'),
    post(channelOf(self), 'You are right: it still counts threads you just answered. I work on it in @th_kqaymgvhgj27, and I answer here once it is fixed.', me, '2026-12-23T09:31:10.000Z'),
    post(channelOf(self), '> the fukcing activity number is even wrong\n\nIt is fixed in 1.53.1, which is live now. It goes down by one the moment you answer.', me, '2026-12-23T10:33:27.406Z', null, 'report'),
    post(channelOf(self), 'the same number is wrong in another place too', null, '2026-12-25T13:58:02.000Z'),
    post(channelOf(self), 'Where do you see the wrong number?\n\n**Replies**\n1. On the browser tab\n2. On the app icon', me, '2026-12-25T13:59:10.000Z', null, 'question'),
  ],
  order: [],
  done: [],
  answered: [],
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
export const setOrder = (order: readonly string[]) => set({ order })
export const muteDirect = (channel: string, isMuted: boolean) => set({ directs: state.directs.map((each) => (each.channel === channel ? { ...each, isMuted } : each)) })
export const setDone = (id: string, isDone: boolean) => set({ done: isDone ? [...state.done, id] : state.done.filter((each) => each !== id) })

/** The rows of Activity: each message that tags the person. A reply under it answers it, and so does the agent that asked, once it read the answer in a later message. */
export const directRows = (now: State): ActivityItem[] =>
  now.posts.flatMap((each) => {
    const label = Object.keys(each.labels)[0]
    if (label === undefined) return []
    const isAnswered = now.answered.includes(each.id) || now.posts.some((other) => other.thread === each.thread && other.by.actor === 'person' && other.createdAt > each.createdAt)
    const isDone = now.done.includes(each.thread)
    const first = now.posts.find((other) => other.id === each.thread) ?? each
    return [{ thread: each.thread, first, post: each, why: label === 'question' && !isAnswered && !isDone ? 'question' : 'tag', label, since: label === 'question' && !isAnswered ? each.createdAt : null, isUnread: !isDone, isAnswered, snoozed: null, saved: null, cleared: isDone ? each.createdAt : null, at: each.createdAt } as ActivityItem]
  })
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
  const from = { id: direct.agent, name: direct.name }
  const answer = (words: string, label: Label | null) =>
    set({ posts: [...state.posts, post(channel, words, from, new Date().toISOString(), under, label)], directs: state.directs.map((each) => (each.channel === channel ? { ...each, isClosed: false } : each)) })
  setTimeout(() => think(channel, true), 700)
  const open = state.posts.find((each) => each.channel === channel && each.labels['question'] !== undefined && directRows(state).some((row) => row.post.id === each.id && row.why === 'question'))
  if (under?.labels['question'] !== undefined) {
    setTimeout(() => (think(channel, false), answer('Thank you. I look at the number there.', null)), 4000)
    return sent
  }
  // An agent reads which message answers its question. The prototype has none, so it looks for the words of the two answers.
  if (open !== undefined && under === null && /\b(tab|icon)\b/i.test(text)) {
    setTimeout(() => (think(channel, false), set({ answered: [...state.answered, open.id] }), answer('Thank you. I look at the number there.', null)), 4000)
    return sent
  }
  if (text.trim().endsWith('?')) {
    setTimeout(() => (think(channel, false), answer(`This is the prototype, so nothing reached ${direct.name}. Its answer to your question will stand here.`, 'answer')), 4000)
  } else {
    setTimeout(() => answer(`This is the prototype, so nothing reached ${direct.name}. It will say here that it works on this, and link the thread it filed, as @th_ehbgmaupoz6x`, null), 4000)
    setTimeout(() => (think(channel, false), answer(`This is the prototype. ${direct.name} will say here that the work is finished.`, 'report')), 10000)
  }
  return sent
}
