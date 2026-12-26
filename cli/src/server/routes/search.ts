import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { filesWith, linesWith, messagesWith, resultsFor, threadsWith } from '../search.js'

const text = z.string().trim().min(2).max(200)

const asked = zValidator('query', z.object({ text }))

const several = z.union([z.string().min(1).transform((one) => [one]), z.array(z.string().min(1))]).default([])

const flag = z.enum(['1']).optional().transform((on) => on === '1')

const question = z.object({ text, case: flag, word: flag, within: z.string().max(200).optional(), without: z.string().max(200).optional(), kind: z.enum(['files', 'posts']).optional(), most: z.coerce.number().int().min(1).max(1000).default(6) })

export const searchRoute = new Hono()
  .get('/', zValidator('query', question), async (c) => {
    const { text, case: isCase, word: isWord, within = '', without = '', kind, most } = c.req.valid('query')
    return c.json(await resultsFor({ text, isCase, isWord, within, without, most, files: kind !== 'posts', posts: kind !== 'files' }, c.req.raw.signal))
  })
  .get('/posts', asked, async (c) => c.json(await threadsWith(c.req.valid('query').text)))
  .get('/files', asked, (c) => c.json(filesWith(c.req.valid('query').text)))
  .get('/lines', zValidator('query', z.object({ text, thread: several, near: several })), async (c) => {
    const { text, thread, near } = c.req.valid('query')
    return c.json(await linesWith(thread, text, near))
  })
  .get('/conversations', asked, async (c) => c.json(await messagesWith(c.req.valid('query').text)))
