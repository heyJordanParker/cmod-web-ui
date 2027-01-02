import { zValidator } from '../validator.js'
import { Hono } from 'hono'
import { z } from 'zod'
import { addingSchema, candidateSchema, inviteSchema, machineSchema, movedSchema, pointSchema, readingsSchema, subagentSchema } from '../../shared/schemas.js'
import { ranges, type Range } from '../../shared/telemetry.js'
import { callHere, NotProvided } from '../cmod.js'

const machines = 'anyhost/Machines'

/** Infinity's Machine Telemetry and Subagent roster. */
const telemetry = 'infinity/Machines'

export const machinesRoute = new Hono()
  .get('/', async (c) => {
    const [listed, adding] = await Promise.all([callHere(z.array(machineSchema), machines, 'machines', []), callHere(z.array(addingSchema), machines, 'adding', [])])
    return c.json({ machines: listed, adding })
  })
  .get('/telemetry', async (c) => {
    try {
      const [readings, subagents] = await Promise.all([callHere(z.array(readingsSchema), telemetry, 'machines', []), callHere(z.array(subagentSchema), telemetry, 'subagents', [])])
      return c.json({ isMeasured: true, readings, subagents })
    } catch (error) {
      // A person without Infinity has the page without graphs.
      if (!(error instanceof NotProvided)) throw error
      return c.json({ isMeasured: false, readings: [], subagents: [] })
    }
  })
  .get('/:machine/history', zValidator('query', z.object({ range: z.enum(Object.keys(ranges) as [Range, ...Range[]]) })), async (c) => c.json(await callHere(z.array(pointSchema), telemetry, 'history', [c.req.param('machine'), c.req.valid('query').range])))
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
