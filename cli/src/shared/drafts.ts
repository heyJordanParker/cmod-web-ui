import { z } from 'zod'

export const draftSchema = z.object({ text: z.string(), at: z.number() })

export type Draft = z.infer<typeof draftSchema>

export type Drafts = Readonly<Record<string, Draft>>

export const withDraft = (drafts: Drafts, key: string, draft: Draft): Drafts => ({ ...drafts, [key]: draft })

/** The newest text of each draft wins, also over the box a person has open: they wrote or sent it later, somewhere else. */
export const taken = (local: Drafts, remote: Drafts): Drafts =>
  Object.entries(remote).reduce((kept, [key, draft]) => (draft.at > (kept[key]?.at ?? -1) ? withDraft(kept, key, draft) : kept), local)

const keptUnder = 'cmod-web-ui:draft:'

const readDraft = (value: string | null): Draft | undefined => (value === null ? undefined : draftSchema.safeParse(JSON.parse(value)).data)

/** The drafts of this browser, each under its own key, because every open tab shares them and one tab holds an older text of a draft another tab writes. */
export const draftsIn = (storage: () => Pick<Storage, 'getItem' | 'setItem'>) => ({
  read: (keys: readonly string[]): Drafts => Object.fromEntries(keys.flatMap((key) => {
    const draft = key.startsWith(keptUnder) ? readDraft(storage().getItem(key)) : undefined
    return draft === undefined ? [] : [[key.slice(keptUnder.length), draft]]
  })),
  keep: (key: string, draft: Draft): void => {
    if (draft.at >= (readDraft(storage().getItem(keptUnder + key))?.at ?? 0)) storage().setItem(keptUnder + key, JSON.stringify(draft))
  },
})
