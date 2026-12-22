import { Hono } from 'hono'
import { skillsNow } from '../skills.js'

export const skillsRoute = new Hono().get('/', async (c) => c.json(await skillsNow()))
