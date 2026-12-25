import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import type { z } from 'zod'
import { arrived, draftSchema, sentDraftSchema, type Drafts } from '../../shared/drafts.js'
import { keepOwn, ownValues } from '../own.js'

const draftKey = 'draft:'

async function drafts(): Promise<Drafts> {
  const found: Record<string, z.infer<typeof draftSchema>> = {}
  for (const [key, value] of Object.entries(await ownValues())) {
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
    await keepOwn(draftKey + key, draft)
    return c.json(draft)
  })
