import { z } from 'zod'

const outgoingSchema = z.object({
  key: z.string(),
  at: z.string(),
  channel: z.string(),
  /** The thread a reply goes to, or null for a new thread. */
  thread: z.string().nullable(),
  /** The reply it answers, or null for the first post. */
  to: z.string().nullable(),
  text: z.string(),
  /** The message box it left, and the words as they stood there. A press on an answer leaves none. */
  from: z.object({ box: z.string(), draft: z.string() }).nullable(),
})

/** A message the person sent, until the server took or refused it. The Board posts a key once, so it is sent again under the same one. */
export type Outgoing = z.infer<typeof outgoingSchema>

const keptUnder = 'cmod-web-ui:sending:'

/** The messages on their way from this browser, each under its own key, because every open tab shares them. */
export const outboxIn = (storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) => ({
  read: (keys: readonly string[]): Outgoing[] =>
    keys
      .filter((key) => key.startsWith(keptUnder))
      .flatMap((key) => outgoingSchema.safeParse(JSON.parse(storage().getItem(key) ?? 'null')).data ?? [])
      .toSorted((a, b) => a.at.localeCompare(b.at)),
  put: (outgoing: Outgoing): void => storage().setItem(keptUnder + outgoing.key, JSON.stringify(outgoing)),
  /** Takes a message out, and says whether this tab is the one that did. */
  take: (key: string): boolean => {
    const isThere = storage().getItem(keptUnder + key) !== null
    storage().removeItem(keptUnder + key)
    return isThere
  },
})

/** A refused message goes back in its box, above what the person wrote there since. */
export const givenBack = (box: string, draft: string): string => (box.trim() === '' || box === draft ? draft : `${draft}\n\n${box}`)
