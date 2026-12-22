import { withCleared } from '../../shared/activity.js'
import type { Level } from '../../shared/board.js'
import { api, read } from './api.js'
import { readAgain } from './lists.js'
import { queries, queryClient } from './query.js'

/** Takes a thread out of Unread as its answer is saved. The list's own change follows, and may be late on a phone. */
export const clearRow = (thread: string): void => void queryClient.setQueryData(queries.activity().queryKey, (rows) => (rows === undefined ? undefined : withCleared(rows, thread)))

const refreshing = <Answer>(queryKey: readonly string[], answer: Promise<Answer>) => answer.finally(() => void readAgain(queryKey))

const inbox = ['board', 'inbox']

const board = ['board']

export type InboxAct = 'read' | 'unread' | 'done' | 'save' | 'unsave' | 'follow' | 'unfollow'

export const inboxAct = (id: string, act: InboxAct) =>
  refreshing(
    inbox,
    read(api.board.inbox[':id'][act].$post({ param: { id } })).then((answer) => {
      if (act === 'done') clearRow(id)
      return answer
    }),
  )

export const remindAt = (id: string, until: string) => refreshing(inbox, read(api.board.inbox[':id'].snooze.$post({ param: { id }, json: { until } })))

export const notifyAbout = (channel: string, level: Level) => refreshing(['board', 'settings'], read(api.board.inbox.level.$put({ json: { channel, level } })))

export type LabelChange = { readonly set?: Record<string, string>; readonly unset?: string[] }

export const changeLabels = (id: string, change: LabelChange) => refreshing(board, read(api.board.threads[':id'].labels.$post({ param: { id }, json: change })))

export const assignTo = (id: string, to: string | null) => refreshing(board, read(api.board.tasks[':id'].assign.$post({ param: { id }, json: { to } })))

export const unblockTask = (id: string) => refreshing(board, read(api.board.tasks[':id'].unblock.$post({ param: { id } })))

export const cancelTask = (id: string, reason: string) => refreshing(board, read(api.board.tasks[':id'].cancel.$post({ param: { id }, json: { reason } })))

/** Reads the posts just drawn. What the page counts as new changes with it. */
export async function readPosts(id: string, posts: readonly string[]): Promise<void> {
  await read(api.board.threads[':id'].read.$post({ param: { id }, json: { posts: [...posts] } }))
  const { queryKey } = queries.thread(id)
  const updatedAt = queryClient.getQueryState(queryKey)?.dataUpdatedAt
  queryClient.setQueryData(queryKey, (held) => (held === undefined ? undefined : { ...held, unread: held.unread.filter((each) => !posts.includes(each)) }), updatedAt === undefined ? {} : { updatedAt })
}
