import { answered, repliedIn, repliedInList, startedIn, type Posting } from '../../shared/early.js'
import type { ActivityView } from '../../shared/activity.js'
import type { ActivityItem, BoardMessage, BoardThread } from '../../shared/board.js'
import type { ServerEvent } from '../../shared/schemas.js'
import { sendable } from '../../shared/attachments.js'
import { api, read } from './api.js'
import { storedIn } from './files.js'
import { change, redraw, type Draw } from './pending.js'
import { queryClient } from './query.js'

export type Body = { readonly text: string }

/** What the Board is sent: the words, and the ids of the files in them. */
const written = async ({ text }: Body) => sendable(await storedIn(text))

const postings = new Map<string, Posting>()

function personAuthor(): Pick<BoardMessage, 'author' | 'by'> {
  for (const [, data] of queryClient.getQueriesData<BoardThread>({ queryKey: ['board', 'thread'] })) {
    const own = data === undefined ? undefined : [data.message, ...data.replies].find((each) => each.by.actor === 'person')
    if (own !== undefined) return { author: own.author, by: own.by }
  }
  return { author: { kind: 'person', handle: 'person', name: 'You' }, by: { actor: 'person' } }
}

function postingOf(channel: string, thread: string | null, text: string, replyTo: string | null): { readonly key: string; readonly posting: Posting } {
  const key = crypto.randomUUID()
  const id = `pending-${key}`
  const posting: Posting = { saved: undefined, message: { id, channel, text, re: thread, replyTo, thread: thread ?? id, labels: {}, reactions: {}, createdAt: new Date().toISOString(), editedAt: null, deleted: false, attachments: [], ...personAuthor() } }
  postings.set(key, posting)
  return { key, posting }
}

/** The Board says which post has a page's key, before any list shows that post. */
export function takePosted({ key, id, version }: Extract<ServerEvent, { type: 'posted' }>): void {
  const posting = postings.get(key)
  if (posting === undefined || posting.saved !== undefined) return
  posting.saved = { id, version }
  redraw()
}

async function send(lane: string, key: string, draws: readonly Draw[], post: () => Promise<BoardMessage>): Promise<BoardMessage> {
  try {
    return await change({
      lane,
      draws,
      refused: 'Not sent',
      send: async () => {
        const saved = await post()
        takePosted({ type: 'posted', key, id: saved.id, version: typeof saved['version'] === 'number' ? saved['version'] : 0 })
        return saved
      },
    })
  } finally {
    postings.delete(key)
  }
}

/** Sends a reply, which stands in its thread at once. */
export function sendReply({ thread, channel, to = null, body }: { readonly thread: string; readonly channel: string; readonly to?: string | null; readonly body: Body }): Promise<BoardMessage> {
  const { key, posting } = postingOf(channel, thread, body.text, to)
  const draws: Draw[] = [
    { key: ['board', 'thread', thread], isExact: true, draw: repliedIn(posting) },
    { key: ['board', 'threads'], draw: repliedInList(posting) },
    { key: ['board', 'inbox', 'activity'], draw: (rows: readonly ActivityItem[], queryKey) => answered(thread, posting.message.createdAt)(rows, (queryKey[3] ?? 'unread') as ActivityView) },
  ]
  return send(thread, key, draws, async () => read(api.board.threads[':id'].replies.$post({ param: { id: to ?? thread }, json: { ...(await written(body)), key } })))
}

/** Starts a thread, which stands in the lists of its channel at once. */
export function startThread(channel: string, body: Body): Promise<BoardMessage> {
  const { key, posting } = postingOf(channel, null, body.text, null)
  const draws: Draw[] = [{ key: ['board', 'threads'], draw: (list, [, , channels, labels]) => startedIn(posting, channels as string[], labels as string[])(list) }]
  return send(`channel ${channel}`, key, draws, async () => read(api.board.threads.$post({ json: { channel, ...(await written(body)), key } })))
}
