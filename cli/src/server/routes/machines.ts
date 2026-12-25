import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { addingSchema, candidateSchema, inviteSchema, machineSchema, movedSchema } from '../../shared/schemas.js'
import { callHere } from '../cmod.js'

const machines = 'anyhost/Machines'

export const machinesRoute = new Hono()
  .get('/', async (c) => {
    const [listed, adding] = await Promise.all([callHere(z.array(machineSchema), machines, 'machines', []), callHere(z.array(addingSchema), machines, 'adding', [])])
    return c.json({ machines: listed, adding })
  })
  .get('/candidates', async (c) => c.json(await callHere(z.array(candidateSchema), machines, 'candidates', [])))
  .post('/', zValidator('json', z.object({ target: z.string().min(1) })), async (c) => {
    await callHere(z.unknown(), machines, 'add', [c.req.valid('json').target])
    return c.json({ ok: true })
  })
  .post('/invite', async (c) => c.json(await callHere(inviteSchema, machines, 'invite', [])))
  .delete('/:machine', async (c) => {
    await callHere(z.unknown(), machines, 'remove', [c.req.param('machine')])
    return c.json({ ok: true })
  })
  .post('/:machine/sessions', zValidator('json', z.object({ folder: z.string().min(1), prompt: z.string().optional(), agent: z.string().min(1).optional(), id: z.uuid().optional() })), async (c) => {
    const { folder, prompt, agent, id } = c.req.valid('json')
    return c.json(await callHere(z.looseObject({ session: z.string(), machine: z.string() }), machines, 'start', [c.req.param('machine'), folder, prompt === '' ? undefined : prompt, { ...(agent === undefined ? {} : { agentType: agent }), ...(id === undefined ? {} : { id }) }]))
  })
  .post('/:machine/move', zValidator('json', z.object({ session: z.string() })), async (c) => c.json(await callHere(movedSchema, machines, 'move', [c.req.valid('json').session, c.req.param('machine')])))
