import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { poolViewSchema, usageTableSchema } from '../../shared/schemas.js'
import { pressed } from '../callers.js'
import { callHere, providerHere } from '../cmod.js'
import { callSession } from '../devices.js'

const pool = 'oneclaude/Pool'

const account = z.object({ account: z.string().min(1) })

export const usageRoute = new Hono()
  .get('/', async (c) => c.json(await callHere(poolViewSchema, pool, 'status', [])))
  .get('/table', zValidator('query', z.object({ period: z.enum(['quarter', 'month', 'week', 'yesterday', 'today']), by: z.enum(['account', 'model', 'agent', 'project', 'time']), units: z.enum(['cost', 'tokens']) })), async (c) => c.json(await callHere(usageTableSchema, pool, 'usage', [c.req.valid('query')])))
  .post('/retry', zValidator('json', account), async (c) => (await callHere(z.unknown(), pool, 'retry', [c.req.valid('json')]), c.json({ ok: true })))
  .post('/panel', zValidator('json', z.object({ page: z.enum(['dashboard', 'sign-in']) })), async (c) => {
    await callHere(z.unknown(), pool, 'openPanel', [c.req.valid('json')])
    return c.json({ device: (await providerHere(pool)).device.name })
  })
  .post('/optimize', zValidator('json', z.object({ session: z.string().min(1) })), async (c) => {
    const { text } = await callHere(z.object({ text: z.string() }), pool, 'optimizePrompt', [])
    return c.json(await callSession(z.looseObject({ state: z.string() }), 'cmod/Sessions', 'send', c.req.valid('json').session, [c.req.valid('json').session, { type: 'prompt', text, as: pressed() }, { caller: 'cmod-web-ui' }]))
  })
  .post('/reset', zValidator('json', account), async (c) => (await callHere(z.unknown(), pool, 'reset', [c.req.valid('json')]), c.json({ ok: true })))
