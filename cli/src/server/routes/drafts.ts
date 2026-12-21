import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { draftSchema, type Drafts } from '../../shared/drafts.js'
import { callHere } from '../cmod.js'

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

const draftKey = 'draft:'

async function drafts(): Promise<Drafts> {
  const found: Record<string, z.infer<typeof draftSchema>> = {}
  for (const [key, value] of Object.entries((await callHere(z.record(z.string(), z.unknown()).nullable(), keyValue, 'all', [store])) ?? {})) {
    const draft = draftSchema.safeParse(value)
    if (key.startsWith(draftKey) && draft.success) found[key.slice(draftKey.length)] = draft.data
  }
  return found
}

export const draftsRoute = new Hono()
  .get('/', async (c) => c.json(await drafts()))
  .put('/', zValidator('json', draftSchema.extend({ key: z.string().min(1) })), async (c) => {
    const { key, text, at } = c.req.valid('json')
    await callHere(z.unknown(), keyValue, 'set', [store, draftKey + key, { text, at }])
    return c.json({ ok: true })
  })
