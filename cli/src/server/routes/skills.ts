import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { agentsAt, skillsNow } from '../skills.js'

export const skillsRoute = new Hono().get('/', async (c) => c.json(await skillsNow())).get('/agents', zValidator('query', z.object({ machine: z.string(), folder: z.string().min(1) })), async (c) => {
  const { machine, folder } = c.req.valid('query')
  return c.json(await agentsAt(machine, folder))
})
