import { answered, repliedIn, repliedInList, startedIn, type Posting } from '../../shared/early.js'
import type { ActivityView } from '../../shared/activity.js'
import type { ActivityItem, BoardMessage, BoardThread } from '../../shared/board.js'
import type { ServerEvent } from '../../shared/schemas.js'
import { sendable } from '../../shared/attachments.js'
import { givenBack, outboxIn, type Outgoing } from '../../shared/outbox.js'
import { api, read, Unanswered } from './api.js'
import { isDirect, sendDirect } from './dms.js'
import { useDrafts } from './drafts.js'
import { storedIn } from './files.js'
import { change, redraw, type Draw } from './pending.js'
import { queryClient } from './query.js'

export type Body = { readonly text: string }

/** The message box a text was written in, and its words as they stood there. */
export type From = { readonly box: string; readonly draft: string }

const outbox = outboxIn(() => localStorage)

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

function postingOf({ key, at, channel, thread, to, text }: Outgoing): Posting {
  const id = `pending-${key}`
  const posting: Posting = { saved: undefined, message: { id, channel, text, re: thread, replyTo: to, thread: thread ?? id, labels: {}, reactions: {}, createdAt: at, editedAt: null, deleted: false, attachments: [], ...personAuthor() } }
  postings.set(key, posting)
  return posting
}

/** The Board says which post has a page's key, before any list shows that post. */
export function takePosted({ key, id, version }: Extract<ServerEvent, { type: 'posted' }>): void {
  const posting = postings.get(key)
  if (posting === undefined || posting.saved !== undefined) return
  posting.saved = { id, version }
  redraw()
}

const drawsOf = ({ channel, thread }: Outgoing, posting: Posting): Draw[] =>
  thread === null
    ? [{ key: ['board', 'threads'], draw: (list, [, , channels, labels]) => startedIn(posting, channels as string[], labels as string[])(list) }]
    : [
        { key: ['board', 'thread', thread], isExact: true, draw: repliedIn(posting) },
        { key: ['board', 'threads'], draw: repliedInList(posting) },
        { key: ['board', 'inbox', 'activity'], draw: (rows: readonly ActivityItem[], queryKey) => answered(thread, posting.message.createdAt)(rows, (queryKey[3] ?? 'unread') as ActivityView) },
      ]

async function post({ key, channel, thread, to, text }: Outgoing): Promise<BoardMessage> {
  const json = { ...(await written({ text })), key }
  return thread === null ? read(api.board.threads.$post({ json: { channel, ...json } })) : read(api.board.threads[':id'].replies.$post({ param: { id: to ?? thread }, json }))
}

const longestWaitMs = 16_000

/** Sends a message until the server takes or refuses it. No answer says neither: the server may have it, and answers the same key with the same post. */
export async function untilTaken<Answer>(ask: () => Promise<Answer>, wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))): Promise<Answer> {
  for (let waitMs = 1000; ; waitMs = Math.min(waitMs * 2, longestWaitMs)) {
    try {
      return await ask()
    } catch (error) {
      if (!(error instanceof Unanswered)) throw error
      await wait(waitMs)
    }
  }
}

/** T3 Code's outbox: a message leaves its box into a list on this device, and stays there until the server took it. Only a refusal puts it back in the box. */
async function send(outgoing: Outgoing): Promise<BoardMessage> {
  const { key, channel, thread, from } = outgoing
  const posting = postingOf(outgoing)
  try {
    const saved = await change({
      lane: thread ?? `channel ${channel}`,
      draws: drawsOf(outgoing, posting),
      refused: 'Not sent',
      send: async () => {
        const answer = await untilTaken(() => post(outgoing))
        takePosted({ type: 'posted', key, id: answer.id, version: typeof answer['version'] === 'number' ? answer['version'] : 0 })
        return answer
      },
    })
    outbox.take(key)
    return saved
  } catch (error) {
    if (outbox.take(key) && from !== null) {
      const { drafts, write } = useDrafts.getState()
      write(from.box, givenBack(drafts[from.box]?.text ?? '', from.draft))
    }
    throw error
  } finally {
    postings.delete(key)
  }
}

function sendNew(message: Omit<Outgoing, 'key' | 'at'>): Promise<BoardMessage> {
  if (isDirect(message.channel)) {
    if (message.from !== null) useDrafts.getState().write(message.from.box, '')
    return Promise.resolve(sendDirect(message.channel, message.text, message.thread === null ? null : (message.to ?? message.thread)))
  }
  const outgoing = { ...message, key: crypto.randomUUID(), at: new Date().toISOString() }
  outbox.put(outgoing)
  if (message.from !== null) useDrafts.getState().write(message.from.box, '')
  return send(outgoing)
}

/** Sends a reply, which stands in its thread at once and leaves its box. */
export const sendReply = ({ thread, channel, to = null, body, from = null }: { readonly thread: string; readonly channel: string; readonly to?: string | null; readonly body: Body; readonly from?: From | null }): Promise<BoardMessage> => sendNew({ channel, thread, to, text: body.text, from })

/** Starts a thread, which stands in the lists of its channel at once and leaves its box. */
export const startThread = (channel: string, body: Body, from: From): Promise<BoardMessage> => sendNew({ channel, thread: null, to: null, text: body.text, from })

/** The texts on their way, whose files this device still holds. */
export const outgoingTexts = (): string[] => outbox.read(Object.keys(localStorage)).map(({ text }) => text)

/** Goes on with each message the last page had not brought to the server. */
export function sendLeft(): void {
  for (const outgoing of outbox.read(Object.keys(localStorage))) send(outgoing).catch((error: unknown) => console.error(`cmod-web-ui could not send a message to ${outgoing.thread ?? outgoing.channel}: ${error instanceof Error ? error.message : String(error)}`))
}
