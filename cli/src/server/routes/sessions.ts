import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { messageSchema, sessionSchema, turnSchema } from '../../shared/schemas.js'
import { call } from '../cmod.js'
import { callSession, heldSession } from '../devices.js'
import { historyOf } from '../history.js'
import { liveSessions } from '../live.js'

const historyTurns = 200

const historyMessages = 2000

const caller = { caller: 'cmod-web-ui' }

export const sessions = new Hono()
  .get('/', async (c) => c.json(await liveSessions()))
  .get('/:id', async (c) => c.json(await callSession(sessionSchema, 'cmod/Sessions', 'session', c.req.param('id'), [c.req.param('id')])))
  .get('/:id/messages', zValidator('query', z.object({ last: z.coerce.number().int().min(1).max(2000).default(300), turn: z.string().optional() })), async (c) => {
    const { last, turn } = c.req.valid('query')
    return c.json(await callSession(z.array(messageSchema), 'cmod/Sessions', 'read', c.req.param('id'), [c.req.param('id'), 'messages', turn === undefined ? { last } : { turn }]))
  })
  .get('/:id/history', async (c) => {
    const id = c.req.param('id')
    const [turns, messages] = await Promise.all([callSession(z.array(turnSchema), 'cmod/Sessions', 'read', id, [id, 'turns', { last: historyTurns }]), callSession(z.array(messageSchema), 'cmod/Sessions', 'read', id, [id, 'messages', { last: historyMessages }])])
    return c.json(historyOf(turns, messages))
  })
  .post('/:id/prompt', zValidator('json', z.object({ text: z.string().trim().min(1) })), async (c) => {
    const { text } = c.req.valid('json')
    return c.json(await callSession(z.looseObject({ state: z.string() }), 'cmod/Sessions', 'send', c.req.param('id'), [c.req.param('id'), { type: 'prompt', text, as: 'person' }, caller]))
  })
  .post('/:id/stop', async (c) => {
    await callSession(z.unknown(), 'cmod/Sessions', 'abort', c.req.param('id'), [c.req.param('id'), null, caller])
    return c.json({ ok: true })
  })
  .post('/:id/visit', zValidator('json', z.object({ at: z.iso.datetime().optional() })), async (c) => {
    const { at } = c.req.valid('json')
    await callSession(z.unknown(), 'cmod/Sessions', 'visit', c.req.param('id'), at === undefined ? [c.req.param('id')] : [c.req.param('id'), at])
    return c.json({ ok: true })
  })
