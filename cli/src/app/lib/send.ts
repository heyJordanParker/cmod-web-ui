import type { BoardMessage, BoardThreads } from '../../shared/board.js'
import { queryClient } from './query.js'

export const sendKey = (target: string) => ['send', target] as const

export const isSending = (target: string) => queryClient.isMutating({ mutationKey: sendKey(target) }) > 0

export const isLastSend = (target: string) => queryClient.isMutating({ mutationKey: sendKey(target) }) === 1

let sent = 0

function personAuthor(): Pick<BoardMessage, 'author' | 'by'> {
  for (const [, data] of queryClient.getQueriesData<{ readonly message: BoardMessage; readonly replies: readonly BoardMessage[] }>({ queryKey: ['board', 'thread'] })) {
    const own = data === undefined ? undefined : [data.message, ...data.replies].find((each) => each.by.actor === 'person')
    if (own !== undefined) return { author: own.author, by: own.by }
  }
  return { author: { kind: 'person', handle: 'person', name: 'You' }, by: { actor: 'person' } }
}

export function pendingMessage(channel: string, thread: string | null, text: string, replyTo: string | null = null): BoardMessage {
  sent += 1
  const id = `pending-${sent}`
  return { id, channel, text, re: thread, replyTo, thread: thread ?? id, labels: {}, reactions: {}, createdAt: new Date().toISOString(), editedAt: null, deleted: false, attachments: [], ...personAuthor() }
}

export type Thread = { readonly message: BoardMessage; readonly replies: readonly BoardMessage[] }

export const withReply = (thread: Thread | undefined, reply: BoardMessage): Thread | undefined => (thread === undefined ? undefined : { ...thread, replies: [...thread.replies, reply] })

export const withoutReply = (thread: Thread | undefined, id: string): Thread | undefined => (thread === undefined ? undefined : { ...thread, replies: thread.replies.filter((each) => each.id !== id) })

export const swappedReply = (thread: Thread | undefined, pending: string, saved: BoardMessage): Thread | undefined =>
  thread === undefined ? undefined : { ...thread, replies: [...thread.replies.filter((each) => each.id !== pending && each.id !== saved.id), saved].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) }

export const withThread = (listing: BoardThreads | undefined, message: BoardMessage): BoardThreads | undefined => (listing === undefined ? undefined : { ...listing, threads: [...listing.threads, { message, replies: 0, last: null, statuses: [] }] })

export const withoutThread = (listing: BoardThreads | undefined, id: string): BoardThreads | undefined => (listing === undefined ? undefined : { ...listing, threads: listing.threads.filter((each) => each.message.id !== id) })

export const swappedThread = (listing: BoardThreads | undefined, pending: string, saved: BoardMessage): BoardThreads | undefined =>
  listing === undefined ? undefined : { ...listing, threads: [...listing.threads.filter((each) => each.message.id !== pending && each.message.id !== saved.id), { message: saved, replies: 0, last: null, statuses: [] }] }
