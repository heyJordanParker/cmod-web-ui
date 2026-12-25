import { z } from 'zod'
import { withChanged } from './page-answers.js'

export const draftSchema = z.object({ text: z.string(), at: z.number() })

export type Draft = z.infer<typeof draftSchema>

export type Drafts = Readonly<Record<string, Draft>>

/** A draft on its way to the server. A page's carries what this device last had from there, so the server changes only the answers it changes. */
export const sentDraftSchema = draftSchema.extend({ key: z.string().min(1), before: z.string().optional() })

/** The draft the server holds once one arrives. A page's that gained another device's answers is newer than the one sent, so its sender takes it too. */
export function arrived(held: Draft | undefined, { text: sent, at, before }: Omit<z.infer<typeof sentDraftSchema>, 'key'>): Draft {
  const text = before === undefined || held === undefined ? sent : withChanged(before, sent, held.text)
  return { text, at: text === sent ? at : Math.max(at, held?.at ?? 0) + 1 }
}

export const withDraft = (drafts: Drafts, key: string, draft: Draft): Drafts => ({ ...drafts, [key]: draft })

export const taken = (local: Drafts, remote: Drafts, focused: string | null): Drafts =>
  Object.entries(remote).reduce((kept, [key, draft]) => (key !== focused && draft.at > (kept[key]?.at ?? -1) ? withDraft(kept, key, draft) : kept), local)
