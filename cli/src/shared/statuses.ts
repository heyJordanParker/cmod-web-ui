import { z } from 'zod'

export const threadStatusSchema = z.looseObject({ actor: z.string(), status: z.literal('thinking'), since: z.string() })

export type ThreadStatus = z.infer<typeof threadStatusSchema>

/** The statuses of a thread after one agent's changed. `since` stays from when the agent started. */
export const statusesAfter = (statuses: readonly ThreadStatus[], actor: string, status: ThreadStatus['status'] | null, at: string): ThreadStatus[] => {
  const others = statuses.filter((each) => each.actor !== actor)
  if (status === null) return others
  return [...others, statuses.find((each) => each.actor === actor) ?? { actor, status, since: at }]
}

/** The agents working on a thread now, each once, in the order they started. */
export const thinkingIn = (statuses: readonly ThreadStatus[]): string[] => [...new Set(statuses.toSorted((a, b) => a.since.localeCompare(b.since)).map((each) => each.actor.replace(/^person\+/, '')))]
