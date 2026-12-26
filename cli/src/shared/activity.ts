import type { ActivityItem, BoardMessage } from './board.js'

export const activityViews = ['unread', 'all', 'saved', 'snoozed', 'done'] as const

export type ActivityView = (typeof activityViews)[number]

export const viewNames: Readonly<Record<ActivityView, string>> = { unread: 'Unread', all: 'All', saved: 'Saved', snoozed: 'Snoozed', done: 'Done' }

/** Why a thread reaches a person: an agent waits on their answer, tagged them, wrote to them in a direct message, or replied in a thread they follow. */
export type Why = 'question' | 'tag' | 'direct' | 'follow'

export const whyNames: Readonly<Record<Why, string>> = { question: 'Waits on you', tag: 'Mentioned you', direct: 'New message', follow: 'Thread reply' }

type Post = Pick<BoardMessage, 'by' | 'references'>

export const isTag = (post: Post) => post.by.actor !== 'person' && (post.references ?? []).some(({ kind }) => kind === 'person')

/** Whether a post asks the person something, as the Board counts it. */
export const asksPerson = (post: Post & Pick<BoardMessage, 'labels'>): boolean => isTag(post) && ['proposal', 'question', 'options'].some((label) => post.labels[label] !== undefined)

type Row = Pick<ActivityItem, 'thread' | 'why' | 'since' | 'isUnread' | 'isAnswered' | 'at'> & { readonly first: { readonly channel: string } }

/** Whether a row still needs the person. An open question does until they reply, and a reaction answers any other row. */
export const isUnanswered = ({ isUnread, isAnswered, why }: Pick<Row, 'isUnread' | 'isAnswered' | 'why'>): boolean => isUnread && (why === 'question' || !isAnswered)

const order: readonly (Why | null)[] = ['question', 'tag', 'direct', 'follow']

/** What Unread lists: what is not answered first, the longest wait for an answer on top, then tags, direct messages, and followed threads, and under them what the person answered and did not clear yet. */
export const unreadRows = <Each extends Row>(rows: readonly Each[]): Each[] => {
  const unread = rows.filter((row) => row.isUnread)
  const waiting = unread.filter(isUnanswered).toSorted((a, b) => order.indexOf(a.why) - order.indexOf(b.why) || (a.why === 'question' ? (a.since ?? '').localeCompare(b.since ?? '') : b.at.localeCompare(a.at)))
  return [...waiting, ...newestFirst(unread.filter((row) => !isUnanswered(row)))]
}

export const newestFirst = <Each extends Row>(rows: readonly Each[]): Each[] => rows.toSorted((a, b) => b.at.localeCompare(a.at))

/** Keeps the open thread's row in its place while an answer sorts it lower, until another one opens. A row that left the list is gone. */
export function withOpen<Each extends Row>(rows: readonly Each[], before: readonly string[], open: string | undefined): readonly Each[] {
  const row = rows.find((each) => each.thread === open)
  const at = open === undefined ? -1 : before.indexOf(open)
  if (row === undefined || at === -1 || isUnanswered(row)) return rows
  const rest = rows.filter((each) => each !== row)
  const above = before.slice(0, at).findLast((each) => rest.some(({ thread }) => thread === each))
  const index = above === undefined ? 0 : rest.findIndex((each) => each.thread === above) + 1
  return [...rest.slice(0, index), row, ...rest.slice(index)]
}

/** The row to open after this one is done or snoozed: the one under it, or the first one left. */
export const rowAfter = <Each extends { readonly thread: string }>(rows: readonly Each[], current: string): Each | undefined => rows[rows.findIndex((row) => row.thread === current) + 1] ?? rows.find((row) => row.thread !== current)

/** The row to open after this one is answered: the next one that is not, or none. */
export const unansweredAfter = <Each extends Row>(rows: readonly Each[], current: string): Each | undefined => rowAfter(rows.filter((row) => row.thread === current || isUnanswered(row)), current)

/** How many rows Unread holds, which every number on the screen shows. */
export const unreadCount = (rows: readonly Row[]): number => rows.filter((row) => row.isUnread).length

export const unreadIn = (rows: readonly Row[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>()
  for (const { first, isUnread } of rows) if (isUnread) counts.set(first.channel, (counts.get(first.channel) ?? 0) + 1)
  return counts
}

export const nextRow = (rows: readonly string[], current: string | undefined, step: 1 | -1): string | undefined => {
  const at = current === undefined ? -1 : rows.indexOf(current)
  if (at === -1) return rows[0]
  return rows[Math.min(rows.length - 1, Math.max(0, at + step))]
}
