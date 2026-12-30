import type { ActivityView } from '../../shared/activity.js'
import type { ActivityItem, BoardThread, InboxSettings, Level, ThreadLevel, ReadMark } from '../../shared/board.js'
import { newIn } from '../../shared/tree.js'
import { allMarksRead, answered, done, eachRow, edited, inItems, inPost, inThread, inThreads, inWork, labeled, marksRead, marksSnoozed, marksUnread, newFrom, reacted, saved, snoozed, unread, withFields, withTask, closedAs, type OnMessage } from '../../shared/early.js'
import { noticeUndo } from '../components/notice.js'
import { isGuest } from './account.js'
import { api, read, untilTaken } from './api.js'
import { change, drawn, type Draw } from './pending.js'
import { listedOf, queries, queryClient, referencesNow } from './query.js'

export type InboxAct = 'read' | 'unread' | 'done' | 'save' | 'unsave'

const threadOf = (id: string) => id.split('-')[0] ?? id

const activityKey = ['board', 'inbox', 'activity']

const inActivity = (draw: (rows: readonly ActivityItem[], view: ActivityView) => readonly ActivityItem[]): Draw => ({ key: activityKey, draw: (rows, queryKey) => draw(rows, (queryKey[3] ?? 'unread') as ActivityView) })

const inMarks = (draw: Draw['draw']): Draw => ({ key: queries.readMarks().queryKey, isExact: true, draw })

const heldThread = (id: string): BoardThread | undefined => queryClient.getQueryData<BoardThread>(['board', 'thread', id])

/** A thread's row, from any list of Activity this page holds. */
const rowIn = (thread: string): ActivityItem | undefined =>
  queryClient.getQueriesData<readonly ActivityItem[]>({ queryKey: activityKey }).flatMap(([, rows]) => rows?.find((row) => row.thread === thread) ?? [])[0]

const channelOf = (thread: string): string => heldThread(thread)?.message.channel ?? rowIn(thread)?.first.channel ?? listedOf(thread)?.message.channel ?? ''

const inUnread = (thread: string, posts: readonly string[]): Draw => ({ key: ['board', 'thread', thread], isExact: true, draw: (held: BoardThread) => withFields(held, { unread: [...posts] }) })

function drawsOf(id: string, act: InboxAct): Draw[] {
  const thread = threadOf(id)
  const row = rowIn(thread)
  const now = new Date().toISOString()
  switch (act) {
    case 'done':
      return [inActivity(done(thread, row, now)), inMarks(marksRead(thread)), inUnread(thread, [])]
    case 'read':
      return [inMarks(marksRead(thread)), inUnread(thread, [])]
    case 'unread': {
      const held = heldThread(thread)
      const posts = held === undefined ? [id] : newFrom(held, id)
      return [inActivity(unread(thread, row)), inMarks(marksUnread(thread, channelOf(thread), id, posts.length)), inUnread(thread, posts)]
    }
    case 'save':
    case 'unsave':
      return [inActivity(saved(thread, row, act === 'save' ? now : null))]
  }
}

const refusedActs: Readonly<Record<InboxAct, string>> = { read: 'Not marked read', unread: 'Not marked unread', done: 'Not done', save: 'Not saved', unsave: 'Not removed from saved' }

export const inboxAct = (id: string, act: InboxAct) => change({ lane: threadOf(id), draws: drawsOf(id, act), refused: refusedActs[act], send: () => read(api.board.inbox[':id'][act].$post({ param: { id } })) })

export const readEverything = () => change({ lane: 'inbox', draws: [inMarks(allMarksRead)], refused: 'Not marked read', send: () => read(api.board.inbox['read-all'].$post()) })

const snooze = (id: string, until: string | null) =>
  change({
    lane: id,
    draws: [inActivity(snoozed(id, rowIn(id), until)), inMarks(marksSnoozed(id, channelOf(id), until))],
    refused: until === null ? 'Still snoozed' : 'Not snoozed',
    send: () => read(api.board.inbox[':id'].snooze.$post({ param: { id }, json: { until } })),
  })

/** Snoozes a thread, with a notice that takes it back. */
export async function remindAt(id: string, until: string) {
  const forget = noticeUndo('snoozed', () => void snooze(id, null).catch(() => undefined))
  try {
    return await snooze(id, until)
  } catch (error) {
    forget()
    throw error
  }
}

const inSettings = (draw: (settings: InboxSettings) => InboxSettings): Draw => ({ key: queries.inboxSettings().queryKey, isExact: true, draw })

export const notifyAbout = (channel: string, level: Level) =>
  change({ lane: 'settings', draws: [inSettings((settings) => withFields(settings, { levels: { ...settings.levels, [channel]: level } }))], refused: 'Notifications did not change', send: () => read(api.board.inbox.level.$put({ json: { channel, level } })) })

export const notifyAboutThread = (thread: string, level: ThreadLevel) =>
  change({ lane: 'settings', draws: [inSettings((settings) => withFields(settings, { threads: { ...settings.threads, [thread]: level } }))], refused: 'Notifications did not change', send: () => read(api.board.inbox[':id'].level.$put({ param: { id: thread }, json: { level } })) })

export const pauseUntil = (until: string | null) => change({ lane: 'settings', draws: [inSettings((settings) => withFields(settings, { paused: until }))], refused: until === null ? 'Still paused' : 'Not paused', send: () => read(api.board.inbox.pause.$put({ json: { until } })) })

/** Changes a post wherever this page shows it. */
const onMessage = (id: string, to: OnMessage): Draw[] => [
  { key: ['board', 'threads'], draw: inThreads(id, to) },
  { key: ['board', 'thread', threadOf(id)], isExact: true, draw: inThread(id, to) },
  { key: activityKey, draw: inItems(id, to) },
  { key: ['post'], draw: inPost(id, to) },
  { key: ['board', 'project'], draw: (work, queryKey) => (queryKey.length === 4 ? inWork(id, to)(work) : work) },
]

export const react = (id: string, emoji: string, isOn: boolean) =>
  change({
    lane: threadOf(id),
    draws: [...onMessage(id, reacted(emoji, isOn)), ...(isOn ? [inActivity((rows, view) => (rows.find((row) => row.thread === threadOf(id))?.why === 'question' ? rows : answered(threadOf(id), postedAt(id))(rows, view)))] : [])],
    refused: isOn ? 'Reaction not added' : 'Reaction not removed',
    send: () => read(api.board.messages[':id'].react.$post({ param: { id }, json: { emoji, remove: !isOn } })),
  })

const postedAt = (id: string): string => {
  const held = heldThread(threadOf(id))
  return (held === undefined ? undefined : [held.message, ...held.replies].find((each) => each.id === id))?.createdAt ?? ''
}

export const editPost = (id: string, text: string) => change({ lane: threadOf(id), draws: onMessage(id, edited(text, new Date().toISOString(), referencesNow(text))), refused: 'Edit not saved', send: () => read(api.board.messages[':id'].edit.$post({ param: { id }, json: { text } })) })

export type LabelChange = { readonly set?: Record<string, string>; readonly unset?: string[] }

export const changeLabels = (id: string, to: LabelChange) => change({ lane: id, draws: onMessage(id, labeled(to.set ?? {}, to.unset ?? [])), refused: 'Label not changed', send: () => read(api.board.threads[':id'].labels.$post({ param: { id }, json: to })) })

export const assignTo = (id: string, to: string | null) => change({ lane: id, draws: onMessage(id, withTask({ for: to })), refused: 'Not assigned', send: () => read(api.board.tasks[':id'].assign.$post({ param: { id }, json: { to } })) })

export const unblockTask = (id: string) => change({ lane: id, draws: onMessage(id, withTask({ blocked: null, blockedBy: [], state: 'ready' })), refused: 'Still blocked', send: () => read(api.board.tasks[':id'].unblock.$post({ param: { id } })) })

export type CloseAs = 'completed' | 'canceled'

export const closeThread = (id: string, as: CloseAs) => change({ lane: id, draws: onMessage(id, closedAs(as)), refused: 'Not closed', send: () => read(api.board.threads[':id'].close.$post({ param: { id }, json: { as } })) })

export const reopenThread = (id: string) => change({ lane: id, draws: onMessage(id, closedAs(null)), refused: 'Not reopened', send: () => read(api.board.threads[':id'].reopen.$post({ param: { id } })) })

/** Reads the posts just drawn. What the page counts as new changes with it. Nobody pressed for it, so it is asked until the server takes it. */
export function readPosts(id: string, posts: readonly string[]): Promise<unknown> {
  if (isGuest()) return Promise.resolve()
  const { queryKey } = queries.thread(id)
  const raw = heldThread(id)
  const held = raw === undefined ? undefined : drawn(queryKey, raw)
  const left = held === undefined ? [] : newIn({ ...held, unread: held.unread.filter((each) => !posts.includes(each)) })
  const draws: Draw[] = [
    { key: queryKey, isExact: true, isWhole: true, draw: (thread: BoardThread) => withFields(thread, { unread: thread.unread.filter((each) => !posts.includes(each)) }) },
    inMarks(left[0] === undefined ? marksRead(id) : (marks: readonly ReadMark[]) => eachRow(marks, (mark) => (mark.thread === id ? withFields(mark, { unread: left.length, unreadFrom: left[0]! }) : mark))),
  ]
  return change({ lane: `read ${id}`, draws, send: () => untilTaken(() => read(api.board.threads[':id'].read.$post({ param: { id }, json: { posts: [...posts] } })), { isAsked: () => true }) })
}
