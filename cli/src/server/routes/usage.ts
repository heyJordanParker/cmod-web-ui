import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { poolViewSchema, usageTableSchema } from '../../shared/schemas.js'
import { callHere } from '../cmod.js'

const pool = 'oneclaude/Pool'

const account = z.object({ account: z.string().min(1) })

export const usageRoute = new Hono()
  .get('/', async (c) => c.json(await callHere(poolViewSchema, pool, 'status', [])))
  .get('/table', zValidator('query', z.object({ period: z.enum(['quarter', 'month', 'week', 'yesterday', 'today']), by: z.enum(['account', 'model', 'agent', 'project', 'time']), units: z.enum(['cost', 'tokens']) })), async (c) => c.json(await callHere(usageTableSchema, pool, 'usage', [c.req.valid('query')])))
  .post('/retry', zValidator('json', account), async (c) => (await callHere(z.unknown(), pool, 'retry', [c.req.valid('json')]), c.json({ ok: true })))
  .post('/reset', zValidator('json', account), async (c) => (await callHere(z.unknown(), pool, 'reset', [c.req.valid('json')]), c.json({ ok: true })))
