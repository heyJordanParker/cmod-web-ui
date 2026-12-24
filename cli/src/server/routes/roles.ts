import { Hono } from 'hono'
import { rolesNow } from '../looks.js'

export const rolesRoute = new Hono().get('/', async (c) => c.json(await rolesNow()))
