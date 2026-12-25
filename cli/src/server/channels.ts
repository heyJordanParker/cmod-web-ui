import { z } from 'zod'
import { ruleSchema, type Channel } from '../shared/board.js'
import { perAccount } from './account.js'
import { app } from './callers.js'
import { call } from './cmod.js'

const listedChannels = z.looseObject({ channels: z.array(z.looseObject({ path: z.string(), lastIndex: z.number().optional(), threads: z.number().optional(), rules: z.array(ruleSchema).optional() })), cursor: z.string().nullable() })

const dynamic = perAccount(() => new Set<string>())

/** Whether a channel is a saved filter, as the last read of the channels said. */
export const isDynamic = (channel: string): boolean => dynamic.now().has(channel)

export async function channels(): Promise<Channel[]> {
  const found: Channel[] = []
  for (let after: string | undefined, page = 0; page < 20; page++) {
    const listed = await call(listedChannels, 'cmod/Board', 'channels', [app(), { limit: 500, ...(after === undefined ? {} : { after }) }])
    found.push(...listed.channels.map((each) => ({ channel: each.path, threads: each.threads ?? 0, at: new Date(each.lastIndex ?? 0).toISOString(), ...(each.rules === undefined || each.rules.length === 0 ? {} : { rules: each.rules }) })))
    if (listed.cursor === null) break
    after = listed.cursor
  }
  dynamic.now().clear()
  for (const each of found) if (each.rules !== undefined) dynamic.now().add(each.channel)
  return found
}

