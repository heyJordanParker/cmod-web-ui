import { z } from 'zod'

export const threadStatusSchema = z.looseObject({ actor: z.string(), status: z.literal('thinking'), since: z.string() })

export type ThreadStatus = z.infer<typeof threadStatusSchema>

const stacked = 3

export const thinkingLine = (names: readonly string[]): string | null => {
  const [first, second] = names
  if (first === undefined) return null
  if (second === undefined) return `${first} is thinking…`
  return names.length === 2 ? `${first} and ${second} are thinking…` : 'Several agents are thinking…'
}

export const shownAvatars = <Each>(each: readonly Each[]): { readonly shown: readonly Each[]; readonly more: number } => ({ shown: each.slice(0, stacked), more: Math.max(0, each.length - stacked) })
