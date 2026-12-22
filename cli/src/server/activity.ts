import { z } from 'zod'
import { mayReach, reachOf } from '../shared/activity.js'
import { activityPageSchema, threadSchema, type ActivityItem, type BoardMessage } from '../shared/board.js'
import { call } from './cmod.js'
import { readThread } from './marks.js'

const board = 'cmod/Board'

type InboxItem = z.infer<typeof activityPageSchema>['items'][number]

type Reach = { readonly reach: ReturnType<typeof reachOf>; readonly post: BoardMessage | null }

/** What each thread's posts said, until one of them changes. */
const known = new Map<string, Reach & { readonly key: string }>()

/** Reads this many threads at once. */
const atOnce = 8

export const forgetReach = (thread: string): void => void known.delete(thread)

async function readReach(item: InboxItem): Promise<Reach> {
  if (!mayReach(item)) return { reach: undefined, post: null }
  const key = JSON.stringify([item.unread, item.mentions, item.unreadFrom, item.reasons, item.first?.task])
  const before = known.get(item.thread)
  if (before?.key === key) return before
  const { message, replies } = await call(threadSchema, board, 'thread', [null, item.thread])
  const posts = [message, ...replies]
  const reach = reachOf(item, posts)
  const read = { key, reach, post: posts.find((each) => each.id === reach?.post) ?? null }
  known.set(item.thread, read)
  return read
}

async function inbox(list: Readonly<Record<string, true>>): Promise<InboxItem[]> {
  const items: InboxItem[] = []
  for (let before: string | undefined; ; ) {
    const page = await call(activityPageSchema, board, 'inboxItems', [null, { limit: 500, ...list, ...(before === undefined ? {} : { before }) }])
    items.push(...page.items)
    if (page.older === null) return items
    before = page.older
  }
}

/** The threads of one of the person's lists that reach them. A saved thread is there because they saved it. */
export async function activityOf(list: Readonly<Record<string, true>> = {}): Promise<ActivityItem[]> {
  const items = await inbox(list)
  const rows: ActivityItem[] = []
  for (let from = 0; from < items.length; from += atOnce)
    for (const [index, { reach, post }] of (await Promise.all(items.slice(from, from + atOnce).map(readReach))).entries()) {
      const { thread, first, last, snoozed, saved, cleared, at, reasons } = items[from + index]!
      if (first === null || (reach === undefined && list['saved'] !== true)) continue
      const shown = post ?? last ?? first
      rows.push({ thread, first, post: shown, why: reach?.why ?? null, label: reach?.label ?? null, since: reach?.since ?? null, isUnread: reach?.isUnread ?? false, reasons, snoozed, saved, cleared, at: reach === undefined ? at : shown.createdAt })
    }
  return rows
}

/** Every thread that reached the person: waiting, snoozed, or done. */
export async function allActivity(): Promise<ActivityItem[]> {
  const lists = await Promise.all([activityOf(), activityOf({ snoozed: true }), activityOf({ cleared: true })])
  return [...new Map(lists.flat().toReversed().map((row) => [row.thread, row])).values()]
}

/** A closed thread's row moves to Done. A new tag brings it back, as it does any row marked Done. */
export async function settleClosed(thread: string): Promise<void> {
  await readThread(thread)
    .then(() => call(z.looseObject({}), board, 'inboxDone', [null, thread]))
    .catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : String(error)
      if (!reason.includes("isn't in your inbox")) console.error(`cmod-web-ui left the closed thread ${thread} in Activity: ${reason}`)
    })
}
