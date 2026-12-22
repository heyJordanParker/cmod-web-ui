import { z } from 'zod'

export const threadStatusSchema = z.looseObject({ actor: z.string(), status: z.literal('thinking'), since: z.string() })

export type ThreadStatus = z.infer<typeof threadStatusSchema>

/** The agents working on a thread now, each once, in the order they started. */
export const thinkingIn = (statuses: readonly ThreadStatus[]): string[] => [...new Set(statuses.toSorted((a, b) => a.since.localeCompare(b.since)).map((each) => each.actor.replace(/^person\+/, '')))]
