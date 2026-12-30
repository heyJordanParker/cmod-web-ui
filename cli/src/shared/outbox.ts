import { z } from 'zod'
import { answeredOnSchema } from './artifacts.js'

const outgoingSchema = z.object({
  key: z.string(),
  at: z.string(),
  channel: z.string(),
  /** The thread a reply goes to, or null for a new thread. */
  thread: z.string().nullable(),
  /** The reply it answers, or null for the first post. */
  to: z.string().nullable(),
  text: z.string(),
  /** The questions it answers, or none for a message about something else. Left out, the Board takes the question it stands under. Version 1.73.1 kept one id. */
  answers: z.union([z.array(z.string()), z.string().transform((id) => [id])]).optional(),
  /** The message box it left, and the words as they stood there. A press on an answer leaves none. */
  from: z.object({ box: z.string(), draft: z.string() }).nullable(),
})

/** A message the person sent, until the server took or refused it. The Board posts a key once, so it is sent again under the same one. */
export type Outgoing = z.infer<typeof outgoingSchema>

const startSchema = z.object({
  /** The new session's id, which starts it once. */
  key: z.uuid(),
  at: z.string(),
  folder: z.string(),
  /** The machine it starts on, or null without anyhost. */
  machine: z.string().nullable(),
  agent: z.string().nullable(),
  prompt: z.string(),
  /** The words as they stood in the box of a new session. */
  draft: z.string(),
})

/** A session the person started, until the server started or refused it. */
export type Start = z.infer<typeof startSchema>

const promptSchema = z.object({
  /** The message's id in cmod, which takes it once. */
  key: z.string(),
  at: z.string(),
  session: z.string(),
  text: z.string(),
  /** The words as they stood in the session's box. A press on an answer leaves none. */
  draft: z.string().nullable(),
  /** Whether it starts the session, because its first start failed. */
  isStart: z.boolean(),
})

/** A prompt the person sent a session, until cmod took or refused it. */
export type Prompt = z.infer<typeof promptSchema>

const answeringSchema = z.object({
  /** The answer's id on the Board, which takes it once. */
  key: z.string(),
  at: z.string(),
  artifact: z.string(),
  version: z.number(),
  on: answeredOnSchema,
  /** The answer in words, for the agent. */
  text: z.string(),
  items: z.record(z.string(), z.string()),
  /** The draft it left, which has it back once it is refused. A page's own button leaves none. */
  draft: z.string().nullable(),
})

/** An answer the person sent from an artifact, until the server took or refused it. */
export type Answering = z.infer<typeof answeringSchema>

type Store = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** What is on its way from this browser, each under its own key, because every open tab shares it. */
const onTheirWay = <Each extends { readonly key: string; readonly at: string }>(keptUnder: string, schema: z.ZodType<Each>) => (storage: Store) => ({
  read: (keys: readonly string[]): Each[] =>
    keys
      .filter((key) => key.startsWith(keptUnder))
      .flatMap((key) => schema.safeParse(JSON.parse(storage().getItem(key) ?? 'null')).data ?? [])
      .toSorted((a, b) => a.at.localeCompare(b.at)),
  put: (each: Each): void => storage().setItem(keptUnder + each.key, JSON.stringify(each)),
  /** Takes one out, and says whether this tab is the one that did. */
  take: (key: string): boolean => {
    const isThere = storage().getItem(keptUnder + key) !== null
    storage().removeItem(keptUnder + key)
    return isThere
  },
})

export const outboxIn = onTheirWay('cmod-web-ui:sending:', outgoingSchema)

export const promptsIn = onTheirWay('cmod-web-ui:prompting:', promptSchema)

export const answeringIn = onTheirWay('cmod-web-ui:answering:', answeringSchema)

export const startsIn = onTheirWay('cmod-web-ui:starting:', startSchema)

/** A refused message goes back in its box, above what the person wrote there since. */
export const givenBack = (box: string, draft: string): string => (box.trim() === '' || box === draft ? draft : `${draft}\n\n${box}`)

/** What another tab left on its way, without what this tab sends already. */
export const mergeFromTab = (found: readonly Outgoing[], sending: { readonly has: (key: string) => boolean }): Outgoing[] => found.filter(({ key }) => !sending.has(key))

/** The box of a refused message. The tab that was refused first puts the words back, and every other one takes them from the browser's store. */
export const refusedBack = <Draft extends { readonly text: string; readonly at: number }>(box: Draft, isFirst: boolean, words: string, at: number): Draft => (isFirst ? { ...box, text: givenBack(box.text, words), at } : box)
