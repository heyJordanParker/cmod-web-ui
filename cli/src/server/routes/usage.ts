import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { poolViewSchema, usageTableSchema, type PoolView } from '../../shared/schemas.js'
import { pressed } from '../callers.js'
import { callHere, NotProvided, providerHere } from '../cmod.js'
import { callSession } from '../devices.js'

const pool = 'oneclaude/Pool'

const account = z.object({ account: z.string().min(1) })

const historySchema = z.object({ now: z.string(), accounts: z.array(z.object({ name: z.string(), hours: z.array(z.object({ at: z.string(), requests: z.number(), outcomes: z.record(z.string(), z.number()) })) })), log: z.array(z.object({ at: z.string(), level: z.string(), text: z.string() })) }).nullable()

let last: PoolView | undefined

/** The pool as oneclaude reads it now, and as it was read last while oneclaude's program is away, as in its update. */
async function poolNow(): Promise<PoolView> {
  try {
    return (last = await callHere(poolViewSchema, pool, 'status', []))
  } catch (error) {
    if (error instanceof NotProvided && last !== undefined) return last
    throw error
  }
}

export const usageRoute = new Hono()
  .get('/', async (c) => c.json(await poolNow()))
  .get('/table', zValidator('query', z.object({ period: z.enum(['quarter', 'month', 'week', 'yesterday', 'today']), by: z.enum(['account', 'model', 'agent', 'project', 'worktree', 'time']), units: z.enum(['cost', 'tokens']), project: z.string().optional() })), async (c) => c.json(await callHere(usageTableSchema, pool, 'usage', [c.req.valid('query')])))
  .get('/history', async (c) => c.json(await callHere(historySchema, pool, 'history', [])))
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
