import type { Level } from '../../shared/board.js'
import { api, read } from './api.js'
import { queryClient } from './query.js'

const refreshing = <Answer>(queryKey: readonly string[], answer: Promise<Answer>) => answer.finally(() => void queryClient.invalidateQueries({ queryKey }))

const inbox = ['board', 'inbox']

const board = ['board']

export type InboxAct = 'read' | 'unread' | 'done' | 'save' | 'unsave' | 'follow' | 'unfollow'

export const inboxAct = (id: string, act: InboxAct) => refreshing(inbox, read(api.board.inbox[':id'][act].$post({ param: { id } })))

export const remindAt = (id: string, until: string) => refreshing(inbox, read(api.board.inbox[':id'].snooze.$post({ param: { id }, json: { until } })))

export const notifyAbout = (channel: string, level: Level) => refreshing(inbox, read(api.board.inbox.level.$put({ json: { channel, level } })))

export type LabelChange = { readonly set?: Record<string, string>; readonly unset?: string[] }

export const changeLabels = (id: string, change: LabelChange) => refreshing(board, read(api.board.threads[':id'].labels.$post({ param: { id }, json: change })))

export const assignTo = (id: string, to: string | null) => refreshing(board, read(api.board.tasks[':id'].assign.$post({ param: { id }, json: { to } })))

export const unblockTask = (id: string) => refreshing(board, read(api.board.tasks[':id'].unblock.$post({ param: { id } })))

export const cancelTask = (id: string, reason: string) => refreshing(board, read(api.board.tasks[':id'].cancel.$post({ param: { id }, json: { reason } })))
