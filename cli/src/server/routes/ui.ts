import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { pressInputSchema, surface, uiPartSchema } from '../../shared/schemas.js'
import { call, providerMods } from '../cmod.js'
import { callSession } from '../devices.js'
import { modsNow, ourMods, type Section } from '../mods.js'

const computer = 'computer:'

const isOurs = (mod: string) => (ourMods as readonly string[]).includes(mod)

const replaced: ReadonlySet<string> = new Set(['cmod/history', 'cmod/settings', 'inbox/tasks', 'rulebook/results'])

const replacedBySection: Readonly<Record<string, Section>> = { 'anyhost/machines': 'machines', 'oneclaude/accounts': 'usage', 'cmod-claude-code/accounts': 'usage' }

const isShown = (sections: readonly Section[]) => (part: { readonly mod: string; readonly id: string }) => {
  const key = `${part.mod}/${part.id}`
  const section = replacedBySection[key]
  return isOurs(part.mod) && !replaced.has(key) && (section === undefined || !sections.includes(section))
}

const partQuery = z.object({ mod: z.string(), id: z.string() })

const contentsSchema = z.looseObject({ contents: z.array(z.looseObject({ uri: z.string(), mimeType: z.string(), text: z.string() })) })

export const ui = new Hono()
  .get('/computer', async (c) => {
    const mods = (await providerMods('cmod/ComputerViews')).filter(isOurs)
    const listed = await Promise.all(mods.map((mod) => call(z.array(uiPartSchema), 'cmod/UI', 'views', [`${computer}${mod}`])))
    return c.json(listed.flat().map((part) => ({ ...part, place: `${computer}${part.mod}` })))
  })
  .get('/:place/parts', async (c) => {
    const place = c.req.param('place')
    const [views, pages, { sections }] = await Promise.all([
      callSession(z.array(uiPartSchema), 'cmod/UI', 'views', place, [place]),
      place.startsWith(computer) ? Promise.resolve([]) : callSession(z.array(uiPartSchema), 'cmod/UI', 'pages', place, [place]),
      modsNow(),
    ])
    const shown = isShown(sections)
    return c.json({ views: views.filter(shown), pages: pages.filter(shown) })
  })
  .get('/:place/draw', zValidator('query', partQuery.extend({ columns: z.coerce.number().int().min(20).max(400).default(100) })), async (c) => {
    const { mod, id, columns } = c.req.valid('query')
    return c.json({ drawing: await callSession(z.unknown(), 'cmod/UI', 'draw', c.req.param('place'), [c.req.param('place'), { mod, id }, { columns, surface }]) })
  })
  .post('/:place/press', zValidator('json', z.object({ handler: z.number().int(), input: pressInputSchema })), async (c) => {
    const { handler, input } = c.req.valid('json')
    await callSession(z.unknown(), 'cmod/UI', 'press', c.req.param('place'), [c.req.param('place'), handler, { ...input, surface }])
    return c.json({ ok: true })
  })
  .post('/:place/show', zValidator('json', z.object({ client: z.string(), parts: z.array(partQuery), isHost: z.boolean().default(false) })), async (c) => {
    const { client, parts, isHost } = c.req.valid('json')
    await callSession(z.unknown(), 'cmod/UI', 'show', c.req.param('place'), [c.req.param('place'), client, parts, { isHost }])
    return c.json({ ok: true })
  })
  .post('/:place/open', zValidator('json', partQuery), async (c) => {
    await callSession(z.unknown(), 'cmod/UI', 'open', c.req.param('place'), [c.req.param('place'), c.req.valid('json')])
    return c.json({ ok: true })
  })
  .post('/:place/close', zValidator('json', partQuery), async (c) => {
    await callSession(z.unknown(), 'cmod/UI', 'close', c.req.param('place'), [c.req.param('place'), c.req.valid('json')])
    return c.json({ ok: true })
  })
  .get('/:place/resource', zValidator('query', z.object({ uri: z.string().startsWith('ui://') })), async (c) => {
    return c.json(await callSession(contentsSchema, 'cmod/UI', 'readResource', c.req.param('place'), [c.req.param('place'), c.req.valid('query').uri]))
  })
  .post('/:place/tool', zValidator('json', z.object({ mod: z.string(), name: z.string(), arguments: z.record(z.string(), z.unknown()).default({}) })), async (c) => {
    const { mod, name, arguments: input } = c.req.valid('json')
    return c.json({ result: await callSession(z.unknown(), 'cmod/Sessions', 'callTool', c.req.param('place'), [c.req.param('place'), { name: `mcp__${mod}__${name}`, input }, { caller: 'cmod-web-ui' }]) })
  })
