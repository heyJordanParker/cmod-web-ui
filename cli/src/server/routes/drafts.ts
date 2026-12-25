import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { arrived, draftSchema, sentDraftSchema, type Drafts } from '../../shared/drafts.js'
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
  .put('/', zValidator('json', sentDraftSchema), async (c) => {
    const { key, ...sent } = c.req.valid('json')
    const draft = arrived(sent.before === undefined ? undefined : (await drafts())[key], sent)
    await callHere(z.unknown(), keyValue, 'set', [store, draftKey + key, draft])
    return c.json(draft)
  })
