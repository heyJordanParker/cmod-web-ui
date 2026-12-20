export const activityFilters = ['all', 'unreads', 'mentions', 'threads', 'tasks', 'reactions', 'saved', 'cleared'] as const

export type ActivityFilter = (typeof activityFilters)[number]

export const filterNames: Readonly<Record<ActivityFilter, string>> = { all: 'All', unreads: 'Unreads', mentions: 'Mentions', threads: 'Threads', tasks: 'Tasks for you', reactions: 'Reactions', saved: 'Saved', cleared: 'Cleared' }

type Item = { readonly thread: string; readonly reasons: readonly string[]; readonly unread: number; readonly at: string }

export const isMention = (item: Item) => item.reasons.includes('mention') || item.reasons.includes('task')

const kept: Readonly<Record<ActivityFilter, (item: Item) => boolean>> = {
  all: () => true,
  unreads: (item) => item.unread > 0,
  mentions: (item) => item.reasons.includes('mention'),
  threads: (item) => item.reasons.includes('thread'),
  tasks: (item) => item.reasons.includes('task'),
  reactions: (item) => item.reasons.includes('reaction'),
  saved: () => true,
  cleared: () => true,
}

export const listOf = (filter: ActivityFilter): 'saved' | 'cleared' | undefined => (filter === 'saved' || filter === 'cleared' ? filter : undefined)

export const activityRows = <Row extends Item>(items: readonly Row[], filter: ActivityFilter): Row[] => items.filter(kept[filter]).toSorted((a, b) => b.at.localeCompare(a.at))

export const activityCounts = (items: readonly Item[]) => ({ mentions: items.filter((item) => item.unread > 0 && isMention(item)).length, unread: items.filter((item) => item.unread > 0).length })

export const nextRow = (rows: readonly string[], current: string | undefined, step: 1 | -1): string | undefined => {
  const at = current === undefined ? -1 : rows.indexOf(current)
  if (at === -1) return rows[0]
  return rows[Math.min(rows.length - 1, Math.max(0, at + step))]
}
