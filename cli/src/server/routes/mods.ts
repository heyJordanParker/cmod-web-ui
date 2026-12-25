import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { here } from '../cmod.js'
import { addressNow } from '../opener.js'
import { modsNow, optionsOf, ourModSchema, readLog, removeMod, setOption, turnMod } from '../mods.js'

const named = zValidator('param', z.object({ name: ourModSchema }))

export const meta = new Hono().get('/', async (c) => {
  const [{ mods, sections }, device, address] = await Promise.all([modsNow(), here(), addressNow()])
  return c.json({ mods, sections, device, address })
})

export const mods = new Hono()
  .post('/:name/on', named, async (c) => (await turnMod(c.req.valid('param').name, true), c.json({ ok: true })))
  .post('/:name/off', named, async (c) => (await turnMod(c.req.valid('param').name, false), c.json({ ok: true })))
  .post('/:name/remove', named, async (c) => (await removeMod(c.req.valid('param').name), c.json({ ok: true })))
  .get('/:name/options', named, async (c) => c.json(await optionsOf(c.req.valid('param').name)))
  .put('/:name/options', named, zValidator('json', z.object({ key: z.string().min(1), value: z.string() })), async (c) => {
    const { key, value } = c.req.valid('json')
    await setOption(c.req.valid('param').name, key, value)
    return c.json({ ok: true })
  })

export const log = new Hono().get('/', async (c) => c.json(await readLog()))

