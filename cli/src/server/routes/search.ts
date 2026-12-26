import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { here } from '../cmod.js'
import { filesWith, linesWith, messagesWith, placesInFiles, placesInPosts, threadsWith } from '../search.js'

const text = z.string().trim().min(2).max(200)

const asked = zValidator('query', z.object({ text }))

const several = z.union([z.string().min(1).transform((one) => [one]), z.array(z.string().min(1))]).default([])

const isOn = z.literal('1').optional().transform((on) => on === '1')

const placesAsked = z.object({ text, isCase: isOn, isWord: isOn, within: z.string().max(200).default(''), without: z.string().max(200).default(''), from: z.string().optional() })

export const searchRoute = new Hono()
  .get('/places/files', zValidator('query', placesAsked.extend({ from: z.string().regex(/^\d+$/).optional() })), async (c) => {
    const { from, ...asked } = c.req.valid('query')
    return c.json({ ...(await placesInFiles(asked, from, c.req.raw.signal)), machine: (await here()).name })
  })
  .get('/places/posts', zValidator('query', placesAsked), async (c) => {
    const { from, ...asked } = c.req.valid('query')
    return c.json(await placesInPosts(asked, from, c.req.raw.signal))
  })
  .get('/posts', asked, async (c) => c.json(await threadsWith(c.req.valid('query').text)))
  .get('/files', asked, (c) => c.json(filesWith(c.req.valid('query').text)))
  .get('/lines', zValidator('query', z.object({ text, thread: several, near: several })), async (c) => {
    const { text, thread, near } = c.req.valid('query')
    return c.json(await linesWith(thread, text, near))
  })
  .get('/conversations', asked, async (c) => c.json(await messagesWith(c.req.valid('query').text)))
