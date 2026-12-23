import type { ActivityItem, BoardMessage, BoardThread, BoardThreads, ReadMark, Task } from './board.js'
import type { ActivityView } from './activity.js'

/** What each press sets in the answers a page holds. An answer that already shows it comes back as the same object. */

const isSame = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

export const withFields = <Row extends object>(row: Row, to: Partial<Row>): Row => (Object.entries(to).every(([key, value]) => isSame(row[key as keyof Row], value)) ? row : { ...row, ...to })

export function eachRow<Row>(rows: readonly Row[], change: (row: Row) => Row | undefined): readonly Row[] {
  const next = rows.flatMap((row) => change(row) ?? [])
  return next.length === rows.length && next.every((row, index) => row === rows[index]) ? rows : next
}

const without = <Row extends { readonly thread: string }>(rows: readonly Row[], thread: string) => eachRow(rows, (row) => (row.thread === thread ? undefined : row))

const inRow = (rows: readonly ActivityItem[], thread: string, change: (row: ActivityItem) => Partial<ActivityItem>) => eachRow(rows, (row) => (row.thread === thread ? withFields(row, change(row)) : row))

const withRow = (rows: readonly ActivityItem[], row: ActivityItem | undefined) => (row === undefined || rows.some((each) => each.thread === row.thread) ? rows : [row, ...rows])

type InActivity = (rows: readonly ActivityItem[], view: ActivityView) => readonly ActivityItem[]

/** A row marked Done leaves every list but All, Saved, and Done. */
export const done = (thread: string, row: ActivityItem | undefined, now: string): InActivity => (rows, view) => {
  if (view === 'unread' || view === 'snoozed') return without(rows, thread)
  const cleared = inRow(rows, thread, (each) => ({ cleared: each.cleared ?? now, snoozed: null }))
  return view === 'done' ? withRow(cleared, row && { ...row, cleared: now, snoozed: null }) : cleared
}

export const snoozed = (thread: string, row: ActivityItem | undefined, until: string | null): InActivity => (rows, view) => {
  if (view === (until === null ? 'snoozed' : 'unread')) return without(rows, thread)
  const changed = inRow(rows, thread, () => ({ snoozed: until }))
  return view === 'snoozed' || (view === 'unread' && row?.cleared === null) ? withRow(changed, row && { ...row, snoozed: until }) : changed
}

export const saved = (thread: string, row: ActivityItem | undefined, at: string | null): InActivity => (rows, view) => {
  if (view === 'saved' && at === null) return without(rows, thread)
  const changed = inRow(rows, thread, (each) => ({ saved: at === null ? null : (each.saved ?? at) }))
  return view === 'saved' ? withRow(changed, row && { ...row, saved: at }) : changed
}

export const followed = (thread: string, row: ActivityItem | undefined, isFollowing: boolean): InActivity => (rows, view) => {
  if (!isFollowing) return eachRow(rows, (each) => (each.thread !== thread ? each : view === 'unread' && each.why === 'follow' ? undefined : withFields(each, { reasons: each.reasons.filter((reason) => reason !== 'thread') })))
  const changed = inRow(rows, thread, (each) => ({ reasons: each.reasons.includes('thread') ? each.reasons : [...each.reasons, 'thread'] }))
  return view === 'unread' || view === 'all' ? withRow(changed, row) : changed
}

export const unread = (thread: string, row: ActivityItem | undefined): InActivity => (rows, view) => {
  if (view === 'done') return without(rows, thread)
  const changed = inRow(rows, thread, () => ({ isUnread: true, cleared: null }))
  return view === 'unread' && row?.snoozed === null ? withRow(changed, { ...row, isUnread: true, cleared: null }) : changed
}

/** The person answered this thread at this time, so what came before it is not unread and waits on nobody. */
export const answered = (thread: string, at: string): InActivity => (rows) => inRow(rows, thread, (row) => (row.post.createdAt <= at ? { isUnread: false, why: null, since: null } : {}))

/** The row of a thread the person starts to follow, before it was ever in their Activity. */
export function followedRow({ message, replies }: BoardThread): ActivityItem {
  const post = replies.at(-1) ?? message
  return { thread: message.id, first: message, post, why: 'follow', label: null, since: null, isUnread: false, reasons: ['thread'], snoozed: null, saved: null, cleared: null, at: post.createdAt }
}

export const marksRead = (thread: string) => (marks: readonly ReadMark[]) => eachRow(marks, (mark) => (mark.thread !== thread ? mark : mark.snoozed === null ? undefined : withFields(mark, { unread: 0, unreadFrom: null })))

export const allMarksRead = (marks: readonly ReadMark[]) => eachRow(marks, (mark) => (mark.snoozed === null ? undefined : withFields(mark, { unread: 0, unreadFrom: null })))

export const marksUnread = (thread: string, channel: string, post: string, count: number) => (marks: readonly ReadMark[]) =>
  marks.some((mark) => mark.thread === thread) ? eachRow(marks, (mark) => (mark.thread === thread && mark.unread === 0 ? { ...mark, unread: count, unreadFrom: post } : mark)) : [...marks, { thread, channel, unread: count, unreadFrom: post, snoozed: null }]

export const marksSnoozed = (thread: string, channel: string, until: string | null) => (marks: readonly ReadMark[]) => {
  if (until === null) return eachRow(marks, (mark) => (mark.thread !== thread ? mark : mark.unread === 0 ? undefined : withFields(mark, { snoozed: null })))
  return marks.some((mark) => mark.thread === thread) ? eachRow(marks, (mark) => (mark.thread === thread ? withFields(mark, { snoozed: until }) : mark)) : [...marks, { thread, channel, unread: 0, unreadFrom: null, snoozed: until }]
}

/** The posts new from this one on, as marking a post unread leaves them. */
export const newFrom = ({ message, replies }: BoardThread, post: string): string[] => {
  const posts = [message, ...replies].toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
  const from = posts.find((each) => each.id === post)?.createdAt
  return from === undefined ? [post] : posts.filter((each) => each.createdAt >= from && (each.id === post || each.by.actor !== 'person')).map((each) => each.id)
}

export type OnMessage = (message: BoardMessage) => BoardMessage

const only = (id: string, change: OnMessage): OnMessage => (message) => (message.id === id ? change(message) : message)

export const inThreads = (id: string, change: OnMessage) => (list: BoardThreads): BoardThreads => withFields(list, { threads: eachRow(list.threads, (row) => sameParts(row, { message: only(id, change)(row.message), last: row.last === null ? null : only(id, change)(row.last) })) as BoardThreads['threads'] })

export const inThread = (id: string, change: OnMessage) => (thread: BoardThread): BoardThread => sameParts(thread, { message: only(id, change)(thread.message), replies: eachRow(thread.replies, only(id, change)) as BoardMessage[] })

export const inItems = (id: string, change: OnMessage) => (rows: readonly ActivityItem[]) => eachRow(rows, (row) => sameParts(row, { first: only(id, change)(row.first), post: only(id, change)(row.post) }))

export const inPost = (id: string, change: OnMessage) => <Post extends { readonly post: BoardMessage; readonly thread: BoardMessage }>(found: Post | null): Post | null => (found === null ? null : sameParts(found, { post: only(id, change)(found.post), thread: only(id, change)(found.thread) } as Partial<Post>))

const closed: ReadonlySet<string | undefined> = new Set(['completed', 'canceled'])

type Work = { readonly tasks: readonly BoardMessage[]; readonly goals: BoardThreads['threads'] }

export const inWork = (id: string, change: OnMessage) => <Shown extends Work>(work: Shown): Shown => sameParts(work, { tasks: eachRow(work.tasks, (task) => (closed.has(only(id, change)(task).task?.state) ? undefined : only(id, change)(task))), goals: eachRow(work.goals, (goal) => sameParts(goal, { message: only(id, change)(goal.message) })) } as Partial<Shown>)

function sameParts<Whole extends object>(whole: Whole, to: Partial<Whole>): Whole {
  return Object.entries(to).every(([key, value]) => whole[key as keyof Whole] === value) ? whole : { ...whole, ...to }
}

const actorsOf = (value: unknown): readonly string[] => (Array.isArray(value) ? value.filter((each) => typeof each === 'string') : [])

/** The person's reaction to a post is on, or it is off. */
export const reacted = (emoji: string, isOn: boolean): OnMessage => (message) => {
  const actors = actorsOf(message.reactions[emoji])
  if (actors.includes('person') === isOn) return message
  const { [emoji]: _, ...rest } = message.reactions
  const next = isOn ? [...actors, 'person'] : actors.filter((actor) => actor !== 'person')
  return { ...message, reactions: next.length === 0 ? rest : { ...message.reactions, [emoji]: next } }
}

export const labeled = (set: Readonly<Record<string, string>>, unset: readonly string[]): OnMessage => (message) => withFields(message, { labels: { ...Object.fromEntries(Object.entries(message.labels).filter(([name]) => !unset.includes(name))), ...set } })

export const edited = (text: string, now: string): OnMessage => (message) => (message.text === text ? message : { ...message, text, references: undefined, editedAt: now })

export const withTask = (to: Partial<Task>): OnMessage => (message) => (message.task === undefined ? message : sameParts(message, { task: withFields(message.task, to) }))

/** A post the page made. The server's key for it tells which post it became. */
export type Posting = { readonly message: BoardMessage; saved: { readonly id: string; readonly version: number } | undefined }

const shownAs = ({ message, saved }: Posting): BoardMessage => (saved === undefined ? message : { ...message, id: saved.id, thread: message.re ?? saved.id })

const versionOf = (message: BoardMessage | null): number => (typeof message?.['version'] === 'number' ? message['version'] : 0)

export const repliedIn = (posting: Posting) => (thread: BoardThread): BoardThread => (thread.replies.some((each) => each.id === posting.saved?.id) ? thread : { ...thread, replies: [...thread.replies, shownAs(posting)] })

/** A row that holds a post as new as this one counts it already, also when an agent answered it first. */
export const repliedInList = (posting: Posting) => (list: BoardThreads): BoardThreads =>
  sameParts(list, { threads: eachRow(list.threads, (row) => (row.message.id !== posting.message.re || (posting.saved !== undefined && versionOf(row.last) >= posting.saved.version) ? row : { ...row, replies: row.replies + 1, last: shownAs(posting) })) as BoardThreads['threads'] })

export const startedIn = (posting: Posting, channels: readonly string[], labels: readonly string[]) => (list: BoardThreads): BoardThreads =>
  labels.length > 0 || (channels.length > 0 && !channels.includes(posting.message.channel)) || list.threads.some((each) => each.message.id === posting.saved?.id) ? list : { ...list, threads: [...list.threads, { message: shownAs(posting), replies: 0, last: null, statuses: [] }] }
