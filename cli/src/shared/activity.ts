export type ActivityTab = 'mentions' | 'all'

type Item = { readonly thread: string; readonly reasons: readonly string[]; readonly unread: number; readonly at: string }

export const isMention = (item: Item) => item.reasons.includes('mention') || item.reasons.includes('task')

export const activityRows = <Row extends Item>(items: readonly Row[], tab: ActivityTab): Row[] => items.filter((item) => tab === 'all' || isMention(item)).toSorted((a, b) => b.at.localeCompare(a.at))

export const activityCounts = (items: readonly Item[]) => ({ mentions: items.filter((item) => item.unread > 0 && isMention(item)).length, unread: items.filter((item) => item.unread > 0).length })
