import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { openFile } from '../files.js'

export const filesRoute = new Hono().get('/', zValidator('query', z.object({ path: z.string().min(1), from: z.string().optional() })), async (c) => {
  const { path, from } = c.req.valid('query')
  const answer = await openFile(path, from)
  if ('problem' in answer) throw new HTTPException(answer.isMissing ? 404 : 422, { message: answer.problem })
  return c.json({ ...answer.file, machine: answer.machine })
})
