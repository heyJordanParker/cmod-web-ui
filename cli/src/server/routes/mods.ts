import { zValidator } from '../validator.js'
import { Hono } from 'hono'
import { z } from 'zod'
import { here } from '../cmod.js'
import { addressNow } from '../opener.js'
import { modsNow, optionsOf, ourModSchema, readLog, removeMod, setOption, turnMod } from '../mods.js'

const named = zValidator('param', z.object({ name: ourModSchema }))

/** Answers whether Infinity's v2 of this app answers on this computer, for the link that switches to it. */
const isV2Up = (): Promise<boolean> =>
  fetch('http://127.0.0.1:47381/', { signal: AbortSignal.timeout(500) }).then(
    () => true,
    () => false,
  )

export const meta = new Hono().get('/', async (c) => {
  const [{ mods, sections }, device, address, isV2] = await Promise.all([modsNow(), here(), addressNow(), isV2Up()])
  return c.json({ mods, sections, device, address, ...(isV2 && { v2: true as const }) })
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

