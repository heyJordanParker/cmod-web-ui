import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { pickedAgain, type Picks } from '../../shared/picks.js'
import { keepOwn, ownValue, ownValues } from '../own.js'

const pickKey = 'pick:'

async function picks(): Promise<Picks> {
  const kept = await ownValues()
  return Object.fromEntries(Object.entries(kept).flatMap(([key, value]) => (key.startsWith(pickKey) && typeof value === 'number' ? [[key.slice(pickKey.length), value]] : [])))
}

export const picksRoute = new Hono()
  .get('/', async (c) => c.json(await picks()))
  .post('/', zValidator('json', z.object({ key: z.string().min(1) })), async (c) => {
    const key = pickKey + c.req.valid('json').key
    const rank = z.number().nullish().parse(await ownValue(key))
    await keepOwn(key, pickedAgain(rank ?? undefined, Date.now()))
    return c.json({ ok: true })
  })
