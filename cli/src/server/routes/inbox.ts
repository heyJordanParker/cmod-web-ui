import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { answeredSchema, givenSchema, itemSchema, listedSchema, pendingSchema } from '../../shared/inbox.js'
import { callHere } from '../cmod.js'

const inbox = 'inbox/Inbox'

const id = zValidator('param', z.object({ id: z.string().min(1) }))

const seen = zValidator('json', z.object({ seen: z.number().int().min(0) }))

export const inboxRoute = new Hono()
  .get('/', async (c) => c.json(await callHere(listedSchema, inbox, 'items', [])))
  .get('/outbox', async (c) => c.json(await callHere(pendingSchema, inbox, 'outbox', [])))
  .get('/items/:id', id, async (c) => c.json(await callHere(itemSchema, inbox, 'item', [c.req.valid('param').id])))
  .get('/items/:id/file', id, zValidator('query', z.object({ path: z.string().min(1) })), async (c) => c.json(await callHere(z.object({ text: z.string() }), inbox, 'file', [c.req.valid('param').id, c.req.valid('query').path])))
  .get('/items/:id/page', id, zValidator('query', z.object({ revision: z.coerce.number().int().min(1), path: z.string().min(1) })), async (c) => {
    const { revision, path } = c.req.valid('query')
    const { html } = await callHere(z.object({ html: z.string() }), inbox, 'page', [c.req.valid('param').id, revision, path])
    return c.html(html, 200, { 'Content-Security-Policy': 'sandbox allow-scripts' })
  })
  .post('/items/:id/answer', id, zValidator('json', z.object({ seen: z.number().int().min(0), given: givenSchema })), async (c) => {
    const { seen: revision, given } = c.req.valid('json')
    return c.json(await callHere(answeredSchema, inbox, 'answer', [c.req.valid('param').id, revision, given]))
  })
  .put('/items/:id/note', id, zValidator('json', z.object({ path: z.string(), revision: z.number().int().min(0), words: z.string(), base: z.number().int().min(0) })), async (c) => {
    const { path, revision, words, base } = c.req.valid('json')
    return c.json(await callHere(answeredSchema, inbox, 'setNote', [c.req.valid('param').id, path, revision, words, base, 'browser']))
  })
  .post('/items/:id/note/drop', id, zValidator('json', z.object({ path: z.string(), revision: z.number().int().min(0), kept: z.enum(['sidebar', 'browser']).optional() })), async (c) => {
    const { path, revision, kept } = c.req.valid('json')
    return c.json(await callHere(answeredSchema, inbox, 'dropNote', [c.req.valid('param').id, path, revision, ...(kept === undefined ? [] : [kept])]))
  })
  .post('/items/:id/read', id, seen, async (c) => c.json(await callHere(answeredSchema, inbox, 'read', [c.req.valid('param').id, c.req.valid('json').seen])))
  .post('/items/:id/unread', id, async (c) => c.json(await callHere(answeredSchema, inbox, 'unread', [c.req.valid('param').id])))
  .post('/items/:id/snooze', id, zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await callHere(answeredSchema, inbox, 'snooze', [c.req.valid('param').id, c.req.valid('json').until])))
  .post('/items/:id/remove', id, async (c) => c.json(await callHere(answeredSchema, inbox, 'remove', [c.req.valid('param').id])))
