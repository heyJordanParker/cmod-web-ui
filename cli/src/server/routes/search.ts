import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { filesWith, linesWith, messagesWith, threadsWith } from '../search.js'

const text = z.string().trim().min(2).max(200)

const asked = zValidator('query', z.object({ text }))

const several = z.union([z.string().min(1).transform((one) => [one]), z.array(z.string().min(1))]).default([])

export const searchRoute = new Hono()
  .get('/posts', asked, async (c) => c.json(await threadsWith(c.req.valid('query').text)))
  .get('/files', asked, (c) => c.json(filesWith(c.req.valid('query').text)))
  .get('/lines', zValidator('query', z.object({ text, thread: several, near: several })), async (c) => {
    const { text, thread, near } = c.req.valid('query')
    return c.json(await linesWith(thread, text, near))
  })
  .get('/conversations', asked, async (c) => c.json(await messagesWith(c.req.valid('query').text)))
