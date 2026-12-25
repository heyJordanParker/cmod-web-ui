import { z } from 'zod'
import { withChanged } from './page-answers.js'

export const draftSchema = z.object({
  text: z.string(),
  at: z.number(),
  /** The refused prompt whose text stands in this box, by its id in cmod's mail. */
  back: z.number().optional(),
  /** The refused prompts the person sent again or dismissed. */
  done: z.array(z.number()).optional(),
  /** Why a message left the box and reached no one, with its text while the box holds another. */
  unsent: z.object({ reason: z.string(), text: z.string().optional() }).optional(),
  /** An edit a person has not saved or canceled, which stands open with no text left too. */
  isOpen: z.literal(true).optional(),
  /** The text an edit was begun from, so saving it never writes over a change made since. */
  base: z.string().optional(),
})

export type Draft = z.infer<typeof draftSchema>

export type Drafts = Readonly<Record<string, Draft>>

/** A draft on its way to the server. A page's carries what this device last had from there, so the server changes only the answers it changes. */
export const sentDraftSchema = draftSchema.extend({ key: z.string().min(1), before: z.string().optional() })

/** The draft the server holds once one arrives. A page's that gained another device's answers is newer than the one sent, so its sender takes it too. */
export function arrived(held: Draft | undefined, { before, ...sent }: Omit<z.infer<typeof sentDraftSchema>, 'key'>): Draft {
  if (before === undefined || held === undefined) return sent
  const text = withChanged(before, sent.text, held.text)
  return { ...sent, text, at: text === sent.text ? sent.at : Math.max(sent.at, held.at) + 1 }
}

export const isPageDraft = (key: string): boolean => key.startsWith('page:')

/** This device's copy of a page's answers and the server's, put together answer by answer. `base` is what the server last had here. With none, as after a reload, both stay, and the later one counts where they differ. */
export function bothAnswers(mine: Draft, theirs: Draft, base: string | undefined): Draft {
  if (mine.text === theirs.text) return theirs
  const [older, newer] = mine.at > theirs.at ? [theirs, mine] : [mine, theirs]
  const text = base === undefined ? withChanged('', newer.text, older.text) : withChanged(base, mine.text, theirs.text)
  return text === theirs.text ? theirs : { text, at: Math.max(mine.at, theirs.at + 1) }
}

export const withDraft = (drafts: Drafts, key: string, draft: Draft): Drafts => ({ ...drafts, [key]: draft })

export const edited = (draft: Draft | undefined, text: string, at: number, base?: string): Draft => {
  const from = draft?.isOpen === true ? draft.base : base
  return { text, at, isOpen: true, ...(from === undefined ? {} : { base: from }) }
}

/** An edit once it is saved or canceled. */
export const closed = (at: number): Draft => ({ text: '', at })

export const openText = (draft: Draft | undefined): string | null => (draft?.isOpen === true ? draft.text : null)

/** The later of two copies of a draft. What either device is done with stays done. */
export function later(one: Draft, other: Draft): Draft {
  const newest = other.at > one.at ? other : one
  const done = [...new Set([...(one.done ?? []), ...(other.done ?? [])])]
  return done.length === (newest.done ?? []).length ? newest : { ...newest, done }
}

/** The newest text of each draft wins, also over the box a person has open: they wrote or sent it later, somewhere else. */
export const taken = (local: Drafts, remote: Drafts): Drafts =>
  Object.entries(remote).reduce((kept, [key, draft]) => {
    const mine = kept[key]
    const draftNow = mine === undefined ? draft : later(mine, draft)
    return draftNow === mine ? kept : withDraft(kept, key, draftNow)
  }, local)

/** The drafts the other devices do not have yet, as when a page closed right after a send. */
export const ahead = (local: Drafts, remote: Drafts): Drafts =>
  Object.fromEntries(Object.entries(local).filter(([key, draft]) => remote[key] === undefined || later(remote[key], draft) !== remote[key]))

const keptUnder = 'cmod-web-ui:draft:'

export const keptAs = (key: string): string => keptUnder + key

const readDraft = (value: string | null): Draft | undefined => (value === null ? undefined : draftSchema.safeParse(JSON.parse(value)).data)

/** The drafts of this browser, each under its own key, because every open tab shares them and one tab holds an older text of a draft another tab writes. */
export const draftsIn = (storage: () => Pick<Storage, 'getItem' | 'setItem'>) => ({
  read: (keys: readonly string[]): Drafts => Object.fromEntries(keys.flatMap((key) => {
    const draft = key.startsWith(keptUnder) ? readDraft(storage().getItem(key)) : undefined
    return draft === undefined ? [] : [[key.slice(keptUnder.length), draft]]
  })),
  keep: (key: string, draft: Draft): void => {
    const stored = readDraft(storage().getItem(keptUnder + key))
    if (draft.at >= (stored?.at ?? 0)) storage().setItem(keptUnder + key, JSON.stringify(stored === undefined ? draft : later(draft, stored)))
  },
})

const inTab = 'cmod-web-ui kept '

/** Takes the edits out of a tab, where they stood until version 1.71.6. */
export const keptInTab = (tab: Pick<Storage, 'getItem' | 'removeItem'>, keys: readonly string[], at: number): Drafts =>
  Object.fromEntries(keys.flatMap((key) => {
    const text: unknown = key.startsWith(inTab) ? JSON.parse(tab.getItem(key) ?? 'null') : null
    if (typeof text !== 'string') return []
    tab.removeItem(key)
    return [[key.slice(inTab.length), edited(undefined, text, at)]]
  }))
