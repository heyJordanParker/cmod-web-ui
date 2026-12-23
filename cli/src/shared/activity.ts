import { isWaitingOnYou, questionIn, waitingSince } from './blockers.js'
import type { BoardMessage, Task } from './board.js'
import { labelDefinitions } from './labels.js'

export const activityViews = ['unread', 'all', 'saved', 'snoozed', 'done'] as const

export type ActivityView = (typeof activityViews)[number]

export const viewNames: Readonly<Record<ActivityView, string>> = { unread: 'Unread', all: 'All', saved: 'Saved', snoozed: 'Snoozed', done: 'Done' }

/** Why a thread reaches a person: an agent waits on their answer, tagged them, or replied in a thread they follow. */
export type Why = 'question' | 'tag' | 'follow'

export const whyNames: Readonly<Record<Why, string>> = { question: 'Waits on you', tag: 'Mentioned you', follow: 'Thread reply' }

type Post = Pick<BoardMessage, 'id' | 'createdAt' | 'editedAt' | 'by' | 'labels' | 'references' | 'reactions'>

type First = { readonly by: { readonly actor: string }; readonly labels: Readonly<Record<string, string>>; readonly task?: Task | undefined }

type Item = { readonly reasons: readonly string[]; readonly unread: number; readonly mentions: number; readonly unreadFrom: string | null; readonly first: First | null }

const person = 'person'

const labelOf = (post: Pick<Post, 'labels'> | undefined): string | null => Object.keys(labelDefinitions).find((label) => post?.labels[label] !== undefined) ?? null

/** The label of a post that asks, so a row that waits never says Answer or Result. */
const askOf = (post: Pick<Post, 'labels'> | undefined): string | null => {
  const label = labelOf(post)
  return label !== null && labelDefinitions[label]?.asks === true ? label : null
}

const isAnswered = ({ by, reactions }: Post) => by.actor === person || Object.values(reactions).some((actors) => Array.isArray(actors) && actors.includes(person))

export const isTag = (post: Post) => post.by.actor !== person && (post.references ?? []).some(({ kind }) => kind === 'person')

/** The Board follows a thread for whoever posted it or is assigned to it. Only the rest were followed by hand. */
export const isFollowed = ({ reasons, first }: Pick<Item, 'reasons' | 'first'>): boolean => reasons.includes('thread') && first?.by.actor !== person && first?.task?.for !== person

/** Whether a thread can reach the person at all, so its posts are worth reading. */
export const mayReach = (item: Item): boolean => item.first !== null && (isWaitingOnYou(item.first.task) || item.reasons.includes('mention') || isFollowed(item))

/** Whether a post of the person asked something an agent then answered, so it settled nothing and what waited before it still waits. */
const gotAnswer = (thread: readonly Post[], at: number): boolean => {
  const after = thread.slice(at + 1)
  const reply = after.findIndex((each) => each.by.actor !== person)
  const next = after.findIndex((each, index) => index > reply && each.by.actor === person)
  return reply !== -1 && after.slice(reply, next === -1 ? undefined : next).some((each) => labelOf(each) === 'answer')
}

/**
 * The post that holds the question: the one the agent links as it asks, then a Proposal, Question, or Options post
 * written or edited since the person last replied, then the one `questionIn` picks. An Answer or a Result holds none, and a post of the person that got an Answer is no reply to the question.
 */
export function askedIn(task: Task, since: string | null, thread: readonly Post[]): Post | undefined {
  const posts = thread.filter((each, at) => at === 0 || (each.by.actor === person ? !gotAnswer(thread, at) : labelOf(each) === null || askOf(each) !== null))
  const inThread = (id: string | undefined) => posts.find((each) => each.id === id)
  const linked = since === null ? undefined : posts.findLast((each) => isTag(each) && each.createdAt >= since)?.references?.findLast(({ kind, id }) => kind === 'thread' && inThread(id) !== undefined)?.id
  const before = posts.filter((each) => since === null || each.createdAt <= since)
  const answered = before.findLast((each) => each.by.actor === person && each.id !== posts[0]?.id)?.createdAt ?? ''
  const theirs = before.filter((each) => each.by.actor !== person)
  return inThread(linked) ?? inThread(/#(th_[\w-]+)/.exec(task.blocked?.reason ?? '')?.[1]) ?? theirs.findLast((each) => askOf(each) !== null && (each.editedAt ?? each.createdAt) > answered) ?? inThread(questionIn(task, posts)) ?? theirs.at(-1) ?? thread.findLast((each) => each.by.actor !== person) ?? thread[0]
}

/**
 * Why a thread reaches the person, and the post that does. A question opens at the post that holds it, not at a note written after it.
 * What reaches them stays unread until they reply or react, and reading it changes nothing.
 */
export function reachOf(item: Item, posts: readonly Post[]): { readonly why: Why; readonly post: string; readonly label: string | null; readonly since: string | null; readonly isUnread: boolean } | undefined {
  const { first } = item
  if (first === null) return undefined
  if (first.task !== undefined && isWaitingOnYou(first.task)) {
    const since = waitingSince(first.task)
    const post = askedIn(first.task, since, posts)
    return post === undefined ? undefined : { why: 'question', post: post.id, label: askOf(post), since: since ?? post.createdAt, isUnread: true }
  }
  const since = posts.slice(posts.findLastIndex(isAnswered) + 1)
  const asked = since.findLast((each) => isTag(each) && askOf(each) !== null)
  if (asked !== undefined) return { why: 'question', post: asked.id, label: labelOf(asked), since: asked.createdAt, isUnread: true }
  const unanswered = since.findLast(isTag)
  if (unanswered !== undefined) return { why: 'tag', post: unanswered.id, label: labelOf(unanswered), since: null, isUnread: true }
  const reply = isFollowed(item) ? since.findLast((each) => each.id !== posts[0]?.id) : undefined
  if (reply !== undefined) return { why: 'follow', post: reply.id, label: labelOf(reply), since: null, isUnread: true }
  const from = item.unread === 0 ? -1 : posts.findIndex((each) => each.id === item.unreadFrom)
  const fresh = from === -1 ? [] : posts.slice(from).filter((each) => each.by.actor !== person)
  const tag = item.mentions === 0 ? undefined : fresh.filter(isTag).slice(-item.mentions)[0]
  if (tag !== undefined) return { why: 'tag', post: tag.id, label: labelOf(tag), since: null, isUnread: true }
  const again = isFollowed(item) ? fresh[0] : undefined
  if (again !== undefined) return { why: 'follow', post: again.id, label: labelOf(again), since: null, isUnread: true }
  const tagged = posts.findLast(isTag)
  if (tagged !== undefined) return { why: 'tag', post: tagged.id, label: labelOf(tagged), since: null, isUnread: false }
  const last = posts.at(-1)
  return isFollowed(item) && last !== undefined ? { why: 'follow', post: last.id, label: labelOf(last), since: null, isUnread: false } : undefined
}

type Row = { readonly thread: string; readonly why: Why | null; readonly since: string | null; readonly isUnread: boolean; readonly at: string; readonly first: { readonly channel: string } }

const order: readonly (Why | null)[] = ['question', 'tag', 'follow']

/** What Unread lists: the longest wait for an answer first, then tags and followed threads, each newest first. */
export const unreadRows = <Each extends Row>(rows: readonly Each[]): Each[] =>
  rows.filter((row) => row.isUnread).toSorted((a, b) => order.indexOf(a.why) - order.indexOf(b.why) || (a.why === 'question' ? (a.since ?? '').localeCompare(b.since ?? '') : b.at.localeCompare(a.at)))

export const newestFirst = <Each extends Row>(rows: readonly Each[]): Each[] => rows.toSorted((a, b) => b.at.localeCompare(a.at))

/** Keeps the open thread's row in its place after it is read or answered, until another one opens. It says what `all` says of it now. */
export function withOpen<Each extends { readonly thread: string }>(rows: readonly Each[], before: readonly Each[], open: string | undefined, all: readonly Each[]): readonly Each[] {
  if (open === undefined || rows.some((row) => row.thread === open)) return rows
  const at = before.findIndex((row) => row.thread === open)
  if (at === -1) return rows
  const above = before.slice(0, at).findLast((row) => rows.some((each) => each.thread === row.thread))
  const index = above === undefined ? 0 : rows.findIndex((row) => row.thread === above.thread) + 1
  return [...rows.slice(0, index), all.find((row) => row.thread === open) ?? before[at]!, ...rows.slice(index)]
}

/** The row to open after this one is answered or done: the one under it, or the first one left. */
export const rowAfter = <Each extends { readonly thread: string }>(rows: readonly Each[], current: string): Each | undefined => rows[rows.findIndex((row) => row.thread === current) + 1] ?? rows.find((row) => row.thread !== current)

/** The questions that still wait on the person, which the red number counts, and every row Unread holds. */
export const activityCounts = (rows: readonly Row[]) => ({ questions: rows.filter((row) => row.why === 'question' && row.isUnread).length, unread: rows.filter((row) => row.isUnread).length })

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
