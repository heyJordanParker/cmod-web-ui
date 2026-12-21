import { z } from 'zod'

export const draftSchema = z.object({ text: z.string(), at: z.number() })

export type Draft = z.infer<typeof draftSchema>

export type Drafts = Readonly<Record<string, Draft>>

export const withDraft = (drafts: Drafts, key: string, draft: Draft): Drafts => ({ ...drafts, [key]: draft })

export const taken = (local: Drafts, remote: Drafts, focused: string | null): Drafts =>
  Object.entries(remote).reduce((kept, [key, draft]) => (key !== focused && draft.at > (kept[key]?.at ?? -1) ? withDraft(kept, key, draft) : kept), local)
