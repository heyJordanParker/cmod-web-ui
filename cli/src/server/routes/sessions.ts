import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { answer } from '../held.js'
import { z } from 'zod'
import { messageSchema, mostMessages, sessionSchema } from '../../shared/schemas.js'
import { messagesHolding } from '../messages.js'
import { HTTPException } from 'hono/http-exception'
import { call, NotProvided } from '../cmod.js'
import { callSession, heldSession, noteDeviceVisit, providerOn } from '../devices.js'
import { keysFor, waitingOf } from '../waiting.js'
import { liveSessions, noteVisit } from '../live.js'
import { noteAgentVisit } from '../agents.js'

const mailSchema = z.looseObject({ deliveredAt: z.string().optional(), failure: z.string().optional() })

const caller = { caller: 'cmod-web-ui' }

const sessionOf = async (id: string) => heldSession(id) ?? (await call(sessionSchema, 'cmod/Sessions', 'session', [id]))

async function waitingNow(id: string) {
  const waiting = waitingOf(await callSession(z.string(), 'cmod/Terminal', 'screen', id, [id]))
  if (waiting === null) throw new HTTPException(409, { message: `Session ${id} shows no choices in its terminal now.` })
  return waiting
}

async function roles(id: string) {
  const provider = await providerOn('roles/Roles', 'roles', id)
  if (provider === undefined) throw new NotProvided(`The machine that runs session ${id} runs no roles.`)
  return provider as Readonly<Record<string, (...args: readonly unknown[]) => Promise<unknown>>>
}

const rolesViewSchema = z.looseObject({ roles: z.array(z.looseObject({ name: z.string(), description: z.string(), color: z.string().optional(), order: z.number() })), defaultRole: z.string() })

const roleSchema = z.looseObject({ role: z.string().nullable() })

export const sessions = new Hono()
  .get('/', async (c) => c.json(await answer('sessions', liveSessions)))
  .post('/', zValidator('json', z.object({ folder: z.string().trim().min(1), prompt: z.string().trim().min(1), agent: z.string().min(1).optional() })), async (c) => {
    const { folder, prompt, agent } = c.req.valid('json')
    const started = await call(z.looseObject({ id: z.string() }), 'cmod/Sessions', 'start', [{ cwd: folder, prompt, ...(agent === undefined ? {} : { agentType: agent }) }])
    return c.json({ session: started.id })
  })
  .get('/:id', async (c) => c.json(await sessionOf(c.req.param('id'))))
  .get('/:id/messages', zValidator('query', z.object({ last: z.coerce.number().int().min(1).max(mostMessages).default(300), turn: z.string().optional(), holding: z.string().optional() })), async (c) => {
    const { last, turn, holding } = c.req.valid('query')
    if (holding !== undefined) return c.json(await messagesHolding(holding, last, (count) => callSession(z.array(messageSchema), 'cmod/Sessions', 'read', c.req.param('id'), [c.req.param('id'), 'messages', { last: count }])))
    return c.json(await callSession(z.array(messageSchema), 'cmod/Sessions', 'read', c.req.param('id'), [c.req.param('id'), 'messages', turn === undefined ? { last } : { turn }]))
  })
  .post('/:id/prompt', zValidator('json', z.object({ text: z.string().trim().min(1) })), async (c) => {
    const { text } = c.req.valid('json')
    return c.json(await callSession(z.looseObject({ id: z.number(), state: z.string() }), 'cmod/Sessions', 'send', c.req.param('id'), [c.req.param('id'), { type: 'prompt', text, as: 'person' }, caller]))
  })
  .get('/:id/mail/:mail', zValidator('param', z.object({ id: z.string(), mail: z.coerce.number().int() })), async (c) => {
    const { id, mail } = c.req.valid('param')
    const [sent] = await callSession(z.array(mailSchema), 'cmod/Sessions', 'read', id, [id, 'mail', { id: mail }])
    if (sent === undefined) throw new HTTPException(404, { message: `Session ${id} has no message ${mail}.` })
    return c.json(sent)
  })
  .get('/:id/waiting', async (c) => c.json(await waitingNow(c.req.param('id'))))
  .post('/:id/answer', zValidator('json', z.object({ choice: z.number().int().min(0) })), async (c) => {
    const id = c.req.param('id')
    const waiting = await waitingNow(id)
    const { choice } = c.req.valid('json')
    if (choice >= waiting.choices.length) throw new HTTPException(409, { message: `The dialog in session ${id} has ${waiting.choices.length} choices now.` })
    await callSession(z.unknown(), 'cmod/Terminal', 'press', id, [id, keysFor(waiting, choice)])
    return c.json({ ok: true })
  })
  .get('/:id/role', async (c) => {
    const id = c.req.param('id')
    const [provider, session] = await Promise.all([roles(id), sessionOf(id)])
    const [view, current] = await Promise.all([provider['roles']!(session.project || session.cwd), provider['current']!(id)])
    const { roles: listed, defaultRole } = rolesViewSchema.parse(view)
    return c.json({ roles: listed.toSorted((a, b) => a.order - b.order).map(({ name, description, color }) => ({ name, description, ...(color === undefined ? {} : { color }) })), defaultRole, role: roleSchema.parse(current).role })
  })
  .post('/:id/role', zValidator('json', z.object({ role: z.string().min(1) })), async (c) => {
    const id = c.req.param('id')
    await (await roles(id))['enter']!(id, c.req.valid('json').role)
    return c.json({ ok: true })
  })
  .post('/:id/stop', async (c) => {
    await callSession(z.unknown(), 'cmod/Sessions', 'abort', c.req.param('id'), [c.req.param('id'), null, caller])
    return c.json({ ok: true })
  })
  .post('/:id/visit', zValidator('json', z.object({ at: z.iso.datetime().optional() })), async (c) => {
    const [id, at] = [c.req.param('id'), c.req.valid('json').at ?? new Date().toISOString()]
    await callSession(z.unknown(), 'cmod/Sessions', 'visit', id, [id, at])
    noteVisit(id, at)
    noteDeviceVisit(id, at)
    noteAgentVisit(id, at)
    return c.json({ ok: true })
  })
