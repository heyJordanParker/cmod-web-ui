import { z } from 'zod'
import { givenBack } from './outbox.js'
import type { Draft } from './drafts.js'

/** A prompt of the person's that a session refused, as cmod's mail keeps it. */
export const refusedSchema = z.object({ mail: z.number(), text: z.string(), reason: z.string(), /** The first prompt of a session that did not start. */ isStart: z.literal(true).optional() })

export type RefusedPrompt = z.infer<typeof refusedSchema>

/** A reason over the box. It holds its text only while the box holds another. */
export type Reason = { readonly mail: number | null; readonly reason: string; readonly text?: string }

const open = (draft: Draft, refused: readonly RefusedPrompt[]) => refused.filter(({ mail }) => draft.done?.includes(mail) !== true)

/** Puts the newest refused prompt back in an empty box. A box that holds a new draft keeps it. */
export function withRefused(draft: Draft, refused: readonly RefusedPrompt[], at: number): Draft {
  const newest = open(draft, refused).at(-1)
  if (newest === undefined || open(draft, refused).some(({ mail }) => mail === draft.back)) return draft
  return draft.text.trim() === '' || draft.text === newest.text ? { ...draft, text: newest.text, at, back: newest.mail } : draft
}

export const reasonsOf = (draft: Draft, refused: readonly RefusedPrompt[]): Reason[] => [
  ...open(draft, refused).map(({ mail, reason, text }) => ({ mail, reason, ...(mail === draft.back ? {} : { text }) })),
  ...(draft.unsent === undefined ? [] : [{ mail: null, ...draft.unsent }]),
]

const doneWith = (draft: Draft, mails: readonly number[]): Pick<Draft, 'done'> => (mails.length === 0 && draft.done === undefined ? {} : { done: [...new Set([...(draft.done ?? []), ...mails])] })

/** The box once its text is sent. A reason whose own text is nowhere else stays. */
export const sentFrom = (draft: Draft, refused: readonly RefusedPrompt[], at: number): Draft => ({
  text: '',
  at,
  ...doneWith(draft, open(draft, refused).filter(({ mail, text }) => mail === draft.back || text === draft.text).map(({ mail }) => mail)),
  ...(draft.unsent?.text === undefined || draft.unsent.text === draft.text ? {} : { unsent: draft.unsent }),
})

export function dismissed({ unsent, ...draft }: Draft, mail: number | null): Draft {
  return mail === null ? draft : { ...draft, ...(unsent === undefined ? {} : { unsent }), ...doneWith(draft, [mail]) }
}

/** Whether the next prompt has to start the session, because its start failed. */
export const isUnstarted = (refused: readonly RefusedPrompt[]): boolean => refused.some(({ isStart }) => isStart === true)

/** The box when a prompt reached no session. */
export const withUnsent = (draft: Draft, text: string, reason: string, at: number): Draft =>
  draft.text.trim() === '' || draft.text === text ? { ...draft, text, at, unsent: { reason } } : { ...draft, at, unsent: { reason, text } }

/** The box of a new session when its start is refused. */
export const withUnstarted = (draft: Draft, text: string, reason: string, at: number): Draft => ({ ...draft, text: givenBack(draft.text, text), at, unsent: { reason } })
