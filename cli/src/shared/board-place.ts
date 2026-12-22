import { z } from 'zod'
import { ruleSchema } from './board.js'

const placeSchema = z.object({ channel: z.string().optional(), rules: z.array(ruleSchema).optional() })

type Place = z.infer<typeof placeSchema>

type Search = Place & { readonly view?: 'activity' | undefined }

const isPlace = ({ channel, rules }: Place) => channel !== undefined || rules !== undefined

/** What the Board remembers of its address: the channel or the filter, never the thread that was open. */
export const placeOf = ({ channel, rules }: Place): string | undefined => (isPlace({ channel, rules }) ? JSON.stringify({ channel, rules }) : undefined)

/** The Board address a clicked reference opens its thread in. */
export function besidePlace<Here extends Search>(here: Here, kept: string | null, threadChannel: string): Here | Place {
  if (isPlace(here) || here.view !== undefined) return here
  const place = kept === null ? undefined : placeSchema.safeParse(JSON.parse(kept)).data
  return place !== undefined && isPlace(place) ? place : { channel: threadChannel }
}
