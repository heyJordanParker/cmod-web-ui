import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { answer } from '../held.js'
import { z } from 'zod'
import { messageSchema, mostMessages, sessionSchema } from '../../shared/schemas.js'
import { messagesHolding } from '../messages.js'
import type { RefusedPrompt } from '../../shared/refused.js'
import { pressed, typed, viewed } from '../callers.js'
import { call } from '../cmod.js'
import { callSession, heldSession, noteDeviceVisit } from '../devices.js'
import { liveSessions, noteVisit } from '../live.js'
import { noteAgentVisit } from '../agents.js'

const mailSchema = z.looseObject({ id: z.number(), text: z.string(), asUser: z.boolean().optional(), caller: z.string().optional(), key: z.string().optional(), failure: z.string().optional() })

/** How far back a refused prompt is looked for. */
const mostMail = 100

const caller = { caller: 'cmod-web-ui' }

const sessionOf = async (id: string) => heldSession(id) ?? (await call(sessionSchema, 'cmod/Sessions', 'session', [id]))

export const sessions = new Hono()
  .get('/', async (c) => c.json(await answer('sessions', liveSessions)))
  .post('/', zValidator('json', z.object({ folder: z.string().trim().min(1), prompt: z.string().trim().min(1), agent: z.string().min(1).optional(), id: z.uuid().optional() })), async (c) => {
    const { folder, prompt, agent, id } = c.req.valid('json')
    const started = await call(z.looseObject({ id: z.string() }), 'cmod/Sessions', 'start', [{ cwd: folder, prompt, as: typed(), ...(id === undefined ? {} : { id }), ...(agent === undefined ? {} : { agentType: agent }) }])
    return c.json({ session: started.id })
  })
  .get('/:id', async (c) => c.json(await sessionOf(c.req.param('id'))))
  .get('/:id/messages', zValidator('query', z.object({ last: z.coerce.number().int().min(1).max(mostMessages).default(300), turn: z.string().optional(), holding: z.string().optional() })), async (c) => {
    const { last, turn, holding } = c.req.valid('query')
    if (holding !== undefined) return c.json(await messagesHolding(holding, last, (count) => callSession(z.array(messageSchema), 'cmod/Sessions', 'read', c.req.param('id'), [c.req.param('id'), 'messages', { last: count }])))
    return c.json(await callSession(z.array(messageSchema), 'cmod/Sessions', 'read', c.req.param('id'), [c.req.param('id'), 'messages', turn === undefined ? { last } : { turn }]))
  })
  .post('/:id/prompt', zValidator('json', z.object({ text: z.string().trim().min(1), key: z.string().min(1), isStart: z.boolean() })), async (c) => {
    const { text, key, isStart } = c.req.valid('json')
    const id = c.req.param('id')
    if (isStart) {
      const { cwd, agentType } = await sessionOf(id)
      await call(z.unknown(), 'cmod/Sessions', 'start', [{ id, cwd, prompt: text, as: typed(), ...(agentType === undefined ? {} : { agentType }) }])
      return c.json({ state: 'starting' })
    }
    const { state } = await callSession(z.looseObject({ state: z.string() }), 'cmod/Sessions', 'send', id, [id, { type: 'prompt', text, id: key, as: typed() }, caller])
    return c.json({ state })
  })
  .get('/:id/refused', async (c) => {
    const id = c.req.param('id')
    const mail = await callSession(z.array(mailSchema), 'cmod/Sessions', 'read', id, [id, 'mail', { last: mostMail }])
    return c.json(
      mail.flatMap((each): RefusedPrompt[] => {
        const isStart = each.key === `start:${id}`
        if (each.failure === undefined || each.asUser !== true || !(isStart || each.caller === caller.caller)) return []
        return [{ mail: each.id, text: each.text, reason: each.failure, ...(isStart ? { isStart } : {}) }]
      }),
    )
  })
  .post('/:id/answer', zValidator('json', z.object({ question: z.string(), choice: z.number().int().min(0) })), async (c) => {
    const id = c.req.param('id')
    await callSession(z.unknown(), 'cmod/Sessions', 'answer', id, [id, c.req.valid('json'), { ...caller, as: pressed() }])
    return c.json({ ok: true })
  })
  .post('/:id/stop', async (c) => {
    await callSession(z.unknown(), 'cmod/Sessions', 'abort', c.req.param('id'), [c.req.param('id'), null, { ...caller, as: pressed() }])
    return c.json({ ok: true })
  })
  .post('/:id/visit', zValidator('json', z.object({ at: z.iso.datetime().optional(), isPressed: z.boolean().default(false) })), async (c) => {
    const { at = new Date().toISOString(), isPressed } = c.req.valid('json')
    const id = c.req.param('id')
    await callSession(z.unknown(), 'cmod/Sessions', 'visit', id, [id, at, { ...caller, as: isPressed ? pressed() : viewed() }])
    noteVisit(id, at)
    noteDeviceVisit(id, at)
    noteAgentVisit(id, at)
    return c.json({ ok: true })
  })
