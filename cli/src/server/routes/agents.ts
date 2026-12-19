import { Hono } from 'hono'
import { agentsNow } from '../agents.js'
import { hereId } from '../cmod.js'

export const agentsRoute = new Hono().get('/', async (c) => c.json(await agentsNow(await hereId())))
