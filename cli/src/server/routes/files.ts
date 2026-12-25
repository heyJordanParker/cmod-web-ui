import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { changesOn, diffOn, openFile, treeOn } from '../files.js'

const checkout = z.object({ on: z.string().min(1), root: z.string().min(1) })

export const filesRoute = new Hono()
  .get('/', zValidator('query', z.object({ path: z.string().min(1), from: z.string().optional() })), async (c) => {
    const { path, from } = c.req.valid('query')
    const answer = await openFile(path, from)
    if ('problem' in answer) throw new HTTPException(answer.isMissing ? 404 : 422, { message: answer.problem })
    return c.json({ ...answer.file, machine: answer.machine, on: answer.on })
  })
  .get('/tree', zValidator('query', checkout), async (c) => c.json(await treeOn(c.req.valid('query').on, c.req.valid('query').root)))
  .get('/changes', zValidator('query', checkout), async (c) => c.json(await changesOn(c.req.valid('query').on, c.req.valid('query').root)))
  .get('/diff', zValidator('query', checkout.extend({ commit: z.string().optional() })), async (c) => {
    const { on, root, commit } = c.req.valid('query')
    return c.json(await diffOn(on, root, commit))
  })
