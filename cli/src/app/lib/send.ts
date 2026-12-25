import { answered, repliedIn, repliedInList, startedIn, type Posting } from '../../shared/early.js'
import type { ActivityView } from '../../shared/activity.js'
import type { ActivityItem, BoardMessage, BoardThread } from '../../shared/board.js'
import type { ServerEvent } from '../../shared/schemas.js'
import { sendable } from '../../shared/attachments.js'
import { create } from 'zustand'
import { givenBack, outboxIn, promptsIn, startsIn, type Outgoing, type Prompt, type Start } from '../../shared/outbox.js'
import { isUnstarted, sentFrom, withUnsent, withUnstarted } from '../../shared/refused.js'
import { isGuest, mustSignIn, ownStorage } from './account.js'
import { api, read, untilTaken } from './api.js'
import { useDrafts } from './drafts.js'
import { storedIn } from './files.js'
import { change, redraw, type Draw } from './pending.js'
import { readAgain } from './lists.js'
import { queries, queryClient } from './query.js'

export type Body = { readonly text: string }

/** The message box a text was written in, and its words as they stood there. */
export type From = { readonly box: string; readonly draft: string }

const outbox = outboxIn(() => ownStorage)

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

function postingOf({ key, at, channel, thread, to, text, answers }: Outgoing): Posting {
  const id = `pending-${key}`
  const posting: Posting = { saved: undefined, message: { id, channel, text, re: thread, replyTo: to, thread: thread ?? id, labels: {}, reactions: {}, createdAt: at, editedAt: null, deleted: false, attachments: [], ...(answers === undefined ? {} : { answersTo: [...answers] }), ...personAuthor() } }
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

const threadOf = (post: string): string => post.split('-')[0] ?? post

const answersIn = (threads: readonly string[], at: string): Draw => ({ key: ['board', 'inbox', 'activity'], draw: (rows: readonly ActivityItem[], queryKey) => threads.reduce((now, thread) => answered(thread, at)(now, (queryKey[3] ?? 'unread') as ActivityView), rows) })

const drawsOf = ({ channel, thread, answers = [] }: Outgoing, posting: Posting): Draw[] =>
  thread === null
    ? [
        { key: ['board', 'threads'], draw: (list, [, , channels, labels]) => startedIn(posting, channels as string[], labels as string[])(list) },
        ...(answers.length === 0 ? [] : [answersIn(answers.map(threadOf), posting.message.createdAt)]),
      ]
    : [
        { key: ['board', 'thread', thread], isExact: true, draw: repliedIn(posting) },
        { key: ['board', 'threads'], draw: repliedInList(posting) },
        answersIn([thread], posting.message.createdAt),
      ]

async function post({ key, channel, thread, to, text, answers }: Outgoing): Promise<BoardMessage> {
  const json = { ...(await written({ text })), key, ...(answers === undefined ? {} : { answers: [...answers] }) }
  return thread === null ? read(api.board.threads.$post({ json: { channel, ...json } })) : read(api.board.threads[':id'].replies.$post({ param: { id: to ?? thread }, json }))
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

async function sendNew(message: Omit<Outgoing, 'key' | 'at'>): Promise<BoardMessage> {
  if (isGuest()) await mustSignIn(message.from === null ? 'answer' : message.thread === null ? 'post' : 'reply')
  const outgoing = { ...message, key: crypto.randomUUID(), at: new Date().toISOString() }
  outbox.put(outgoing)
  if (message.from !== null) useDrafts.getState().write(message.from.box, '')
  return send(outgoing)
}

/** Sends a reply, which stands in its thread at once and leaves its box. `answers` is the question it ends, and every other one in the thread stays. */
export const sendReply = ({ thread, channel, to = null, answers, body, from = null }: { readonly thread: string; readonly channel: string; readonly to?: string | null; readonly answers?: readonly string[] | undefined; readonly body: Body; readonly from?: From | null }): Promise<BoardMessage> => sendNew({ channel, thread, to, text: body.text, from, ...(answers === undefined ? {} : { answers: [...answers] }) })

/** Starts a thread, which stands in the lists of its channel at once and leaves its box. A message in a direct message names the questions it answers. */
export const startThread = (channel: string, body: Body, from: From | null, answers?: readonly string[]): Promise<BoardMessage> => sendNew({ channel, thread: null, to: null, text: body.text, from, ...(answers === undefined ? {} : { answers: [...answers] }) })

const said = (error: unknown): string => (error instanceof Error ? error.message : String(error))

const prompts = promptsIn(() => ownStorage)

/** The last prompt on its way to each session, because the next one goes after it. */
const lanes = new Map<string, Promise<unknown>>()

function prompt(sent: Prompt): Promise<{ readonly state: string }> {
  const { key, session, text, draft, isStart } = sent
  const ask = async () => read(api.sessions[':id'].prompt.$post({ param: { id: session }, json: { text: await storedIn(text), key, isStart } }))
  const taken = (lanes.get(session) ?? Promise.resolve()).then(() => untilTaken(ask))
  const settled = taken.then(
    (answer) => (prompts.take(key), answer),
    (error: unknown) => {
      if (prompts.take(key)) useDrafts.getState().change(`session:${session}`, (before) => withUnsent(before, draft ?? text, said(error), Date.now()))
      throw error
    },
  )
  lanes.set(session, settled.catch(() => undefined))
  return settled
}

/** Sends a session a prompt. From cmod's answer on the prompt is cmod's, and one the session refuses comes back from there. */
export async function sendPrompt(session: string, text: string, draft: string | null): Promise<{ readonly state: string }> {
  if (isGuest()) await mustSignIn('prompt')
  const refused = queryClient.getQueryData(queries.refused(session).queryKey) ?? []
  const sent = { key: crypto.randomUUID(), at: new Date().toISOString(), session, text, draft, isStart: isUnstarted(refused) }
  prompts.put(sent)
  if (draft !== null) useDrafts.getState().change(`session:${session}`, (before) => sentFrom({ ...before, text: draft }, refused, Date.now()))
  return prompt(sent)
}

const starts = startsIn(() => ownStorage)

export const newSessionBox = 'new-session'

/** The sessions on their way, each with the id the server answers once it started. */
export const useStarts = create<readonly { readonly key: string; readonly session: Promise<string> }[]>(() => [])

async function askToStart({ folder, machine, agent, prompt, key: id }: Start): Promise<string> {
  const json = { folder, prompt: await storedIn(prompt), id, ...(agent === null ? {} : { agent }) }
  return (await (machine === null ? read(api.sessions.$post({ json })) : read(api.machines[':machine'].sessions.$post({ param: { machine }, json })))).session
}

function start(starting: Start): void {
  const { key, draft } = starting
  const session = untilTaken(() => askToStart(starting))
  useStarts.setState((before) => [...before, { key, session }], true)
  session
    .then(
      () => {
        starts.take(key)
        void readAgain(['sessions'])
      },
      (error: unknown) => {
        if (starts.take(key)) useDrafts.getState().change(newSessionBox, (before) => withUnstarted(before, draft, said(error), Date.now()))
      },
    )
    .finally(() => useStarts.setState((before) => before.filter((each) => each.key !== key), true))
}

/** Starts a session under an id of its own, so one asked for again after a lost answer is the same one. */
export async function startSession(asked: Omit<Start, 'key' | 'at'>): Promise<void> {
  if (isGuest()) await mustSignIn('prompt')
  const starting = { ...asked, key: crypto.randomUUID(), at: new Date().toISOString() }
  starts.put(starting)
  useDrafts.getState().change(newSessionBox, () => ({ text: '', at: Date.now() }))
  start(starting)
}

/** The texts on their way, whose files this device still holds. */
export const outgoingTexts = (): string[] => [...outbox.read(ownStorage.keys()).map(({ text }) => text), ...starts.read(ownStorage.keys()).map(({ prompt }) => prompt), ...prompts.read(ownStorage.keys()).map(({ text }) => text)]

/** Goes on with each message the last page had not brought to the server. */
export function sendLeft(): void {
  for (const sent of prompts.read(ownStorage.keys())) prompt(sent).catch((error: unknown) => console.error(`cmod-web-ui could not send a prompt to ${sent.session}: ${said(error)}`))
  for (const starting of starts.read(ownStorage.keys())) start(starting)
  for (const outgoing of outbox.read(ownStorage.keys())) send(outgoing).catch((error: unknown) => console.error(`cmod-web-ui could not send a message to ${outgoing.thread ?? outgoing.channel}: ${error instanceof Error ? error.message : String(error)}`))
}
