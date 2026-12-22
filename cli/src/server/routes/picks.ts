import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { pickedAgain, type Picks } from '../../shared/picks.js'
import { callHere } from '../cmod.js'

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

const pickKey = 'pick:'

async function picks(): Promise<Picks> {
  const kept = (await callHere(z.record(z.string(), z.unknown()).nullable(), keyValue, 'all', [store])) ?? {}
  return Object.fromEntries(Object.entries(kept).flatMap(([key, value]) => (key.startsWith(pickKey) && typeof value === 'number' ? [[key.slice(pickKey.length), value]] : [])))
}

export const picksRoute = new Hono()
  .get('/', async (c) => c.json(await picks()))
  .post('/', zValidator('json', z.object({ key: z.string().min(1) })), async (c) => {
    const key = pickKey + c.req.valid('json').key
    const rank = await callHere(z.number().nullish(), keyValue, 'get', [store, key])
    await callHere(z.unknown(), keyValue, 'set', [store, key, pickedAgain(rank ?? undefined, Date.now())])
    return c.json({ ok: true })
  })
