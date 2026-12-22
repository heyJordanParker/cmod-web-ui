import { isWaitingOnYou } from './blockers.js'
import type { Task } from './board.js'

export const activityFilters = ['all', 'unreads', 'mentions', 'threads', 'tasks', 'reactions', 'saved', 'cleared'] as const

export type ActivityFilter = (typeof activityFilters)[number]

export const filterNames: Readonly<Record<ActivityFilter, string>> = { all: 'All', unreads: 'Unreads', mentions: 'Mentions', threads: 'Threads', tasks: 'Tasks for you', reactions: 'Reactions', saved: 'Saved', cleared: 'Cleared' }

type Item = { readonly thread: string; readonly reasons: readonly string[]; readonly unread: number; readonly mentions: number; readonly at: string; readonly first: { readonly channel: string; readonly task?: Task | undefined } | null }

export const isForYou = (item: Item) => item.mentions > 0 || isWaitingOnYou(item.first?.task)

export const forYouIn = (items: readonly Item[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>()
  for (const item of items) if (item.first !== null && isForYou(item)) counts.set(item.first.channel, (counts.get(item.first.channel) ?? 0) + 1)
  return counts
}

const first = (item: Item, reasons: readonly string[]) => reasons.find((reason) => item.reasons.includes(reason))

export const reasonOf = (item: Item): string => (isWaitingOnYou(item.first?.task) ? 'review' : ((item.mentions > 0 ? first(item, ['mention', 'answer']) : undefined) ?? first(item, ['task', 'reaction', 'thread', 'channel', 'mention', 'answer']) ?? ''))

const kept: Readonly<Record<ActivityFilter, (item: Item) => boolean>> = {
  all: () => true,
  unreads: (item) => item.unread > 0,
  mentions: (item) => isForYou(item) || item.reasons.includes('mention') || item.reasons.includes('answer'),
  threads: (item) => item.reasons.includes('thread'),
  tasks: (item) => item.reasons.includes('task'),
  reactions: (item) => item.reasons.includes('reaction'),
  saved: () => true,
  cleared: () => true,
}

export const listOf = (filter: ActivityFilter): 'saved' | 'cleared' | undefined => (filter === 'saved' || filter === 'cleared' ? filter : undefined)

export const activityRows = <Row extends Item>(items: readonly Row[], filter: ActivityFilter): Row[] => items.filter(kept[filter]).toSorted((a, b) => b.at.localeCompare(a.at))

export const activityCounts = (items: readonly Item[]) => ({ forYou: items.filter(isForYou).length, unread: items.filter((item) => item.unread > 0).length })

export const nextRow = (rows: readonly string[], current: string | undefined, step: 1 | -1): string | undefined => {
  const at = current === undefined ? -1 : rows.indexOf(current)
  if (at === -1) return rows[0]
  return rows[Math.min(rows.length - 1, Math.max(0, at + step))]
}
