import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { HTTPException } from 'hono/http-exception'
import { inboxSettingsSchema, levels, boardMessageSchema, downloadSchema, inboxPageSchema, ruleSchema, sidebarSchema, threadSchema, threadsSchema, versionsSchema, type ReadMark } from '../../shared/board.js'
import { activityOf, allActivity } from '../activity.js'
import { channels } from '../channels.js'
import { call, callHere } from '../cmod.js'
import { answer, changed } from '../held.js'
import { sizesIn } from '../picture-sizes.js'
import { linkedIn, postsOf } from '../posts.js'
import { threadsList } from '../../shared/changes.js'

const board = 'cmod/Board'

const ok = z.looseObject({ ok: z.literal(true) })

const id = zValidator('param', z.object({ id: z.string().min(1) }))

const attachmentIds = z.array(z.string().min(1)).max(10).optional()

const attachmentSchema = z.looseObject({ id: z.string(), name: z.string(), type: z.string(), size: z.number() })

const labelQuery = z.union([z.string().min(1), z.array(z.string().min(1))]).optional()

const listOf = (given: string | string[] | undefined) => (given === undefined ? undefined : Array.isArray(given) ? given : [given])

type Threads = z.infer<typeof threadsSchema>

async function threadsIn(channels: readonly string[], label: readonly string[]): Promise<Threads> {
  const filter = { limit: 500, ...(label.length === 0 ? {} : { label: [...label] }) }
  const pages = await Promise.all((channels.length === 0 ? [undefined] : channels).map((channel) => call(threadsSchema, board, 'threads', [null, { ...filter, ...(channel === undefined ? {} : { channel }) }])))
  const unreached = [...new Set(pages.flatMap((page) => page.unreached ?? []))]
  return { threads: pages.flatMap((page) => page.threads), older: pages.find((page) => page.older !== null)?.older ?? null, ...(unreached.length === 0 ? {} : { unreached }) }
}

const channelPath = zValidator('param', z.object({ path: z.string().min(1) }))

const channelAnswer = z.looseObject({ path: z.string() })

async function inboxItems<Item>(schema: z.ZodType<{ items: Item[]; older: string | null }>, list: Readonly<Record<string, true>>): Promise<Item[]> {
  const items: Item[] = []
  for (let before: string | undefined; ; ) {
    const page = await call(schema, board, 'inboxItems', [null, { limit: 500, ...list, ...(before === undefined ? {} : { before }) }])
    items.push(...page.items)
    if (page.older === null) return items
    before = page.older
  }
}

const readMarksOf = async (list: Readonly<Record<string, true>>): Promise<ReadMark[]> => (await inboxItems(inboxPageSchema, list)).map((item) => ({ thread: item.thread, channel: item.first?.channel ?? '', unread: item.unread, unreadFrom: item.unreadFrom, message: item.message, snoozed: item.snoozed }))

const readMarks = async (): Promise<ReadMark[]> => (await Promise.all([readMarksOf({}), readMarksOf({ snoozed: true })])).flat()

const readMark = z.looseObject({ id: z.string() })

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

export const boardRoute = new Hono()
  .get('/sidebar', async (c) => c.json(sidebarSchema.parse((await callHere(z.unknown(), keyValue, 'get', [store, 'sidebar'])) ?? { sections: [] })))
  .put('/sidebar', zValidator('json', sidebarSchema), async (c) => {
    await callHere(z.unknown(), keyValue, 'set', [store, 'sidebar', c.req.valid('json')])
    return c.json({ ok: true })
  })
  .use('/inbox/*', async (c, next) => {
    await next()
    if (c.req.method !== 'GET') changed((list) => list === 'activity' || list === 'marks')
  })
  .get('/inbox', async (c) => c.json(await answer('marks', readMarks)))
  .get('/activity', zValidator('query', z.object({ list: z.enum(['all', 'saved', 'snoozed', 'done']).optional() })), async (c) => {
    const { list } = c.req.valid('query')
    if (list === undefined) return c.json(await answer('activity', () => activityOf()))
    return c.json({ at: null, list: list === 'all' ? await allActivity() : await activityOf({ [list === 'done' ? 'cleared' : list]: true }) })
  })
  .get('/inbox/settings', async (c) => c.json(await call(inboxSettingsSchema, board, 'inboxSettings', [null])))
  .put('/inbox/level', zValidator('json', z.object({ channel: z.string().min(1), level: z.enum(levels) })), async (c) => {
    const { channel, level } = c.req.valid('json')
    return c.json(await call(z.looseObject({}), board, 'inboxLevel', [null, channel, level]))
  })
  .put('/inbox/pause', zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await call(z.looseObject({}), board, 'inboxPause', [null, c.req.valid('json').until])))
  .post('/inbox/:id/save', id, async (c) => c.json(await call(z.looseObject({}), board, 'inboxSave', [null, c.req.valid('param').id])))
  .post('/inbox/:id/unsave', id, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'inboxUnsave', [null, c.req.valid('param').id])))
  .post('/inbox/read-all', async (c) => c.json(await call(z.looseObject({ marked: z.number() }), board, 'inboxMarkAll', [null])))
  .post('/inbox/:id/done', id, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'inboxDone', [null, c.req.valid('param').id])))
  .post('/inbox/:id/unfollow', id, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'inboxUnfollow', [null, c.req.valid('param').id])))
  .post('/inbox/:id/follow', id, async (c) => c.json(await call(z.looseObject({}), board, 'inboxFollow', [null, { id: c.req.valid('param').id }])))
  .post('/inbox/:id/read', id, async (c) => c.json(await call(readMark, board, 'inboxMark', [null, c.req.valid('param').id])))
  .post('/inbox/:id/unread', id, async (c) => c.json(await call(readMark, board, 'inboxMark', [null, c.req.valid('param').id, { unread: true }])))
  .post('/inbox/:id/snooze', id, zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await call(readMark, board, 'inboxSnooze', [null, c.req.valid('param').id, c.req.valid('json').until])))
  .get('/channels', async (c) => c.json(await channels()))
  .post('/channels', zValidator('json', z.object({ path: z.string().trim().min(1), rules: z.array(ruleSchema).optional() })), async (c) => {
    const { path, rules } = c.req.valid('json')
    const made = await call(z.looseObject({ channel: channelAnswer, created: z.boolean() }), board, 'createChannel', [null, path, rules === undefined ? {} : { rules }])
    if (!made.created) throw new HTTPException(409, { message: `A channel named ${path} already exists.` })
    return c.json(made.channel)
  })
  .post('/channels/:path/rename', channelPath, zValidator('json', z.object({ to: z.string().trim().min(1) })), async (c) => c.json(await call(channelAnswer, board, 'renameChannel', [null, c.req.valid('param').path, c.req.valid('json').to])))
  .post('/channels/:path/archive', channelPath, async (c) => c.json(await call(channelAnswer, board, 'archiveChannel', [null, c.req.valid('param').path])))
  .delete('/channels/:path', channelPath, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'deleteChannel', [null, c.req.valid('param').path])))
  .get('/threads', zValidator('query', z.object({ channel: labelQuery, label: labelQuery })), async (c) => {
    const { channel, label } = c.req.valid('query')
    const [channels, labels] = [listOf(channel) ?? [], listOf(label) ?? []]
    return c.json(await answer(threadsList(channels, labels), () => threadsIn(channels, labels)))
  })
  .get('/messages/:id/versions', id, async (c) => c.json(await call(versionsSchema, board, 'versions', [c.req.valid('param').id])))
  .get('/posts', zValidator('query', z.object({ id: z.union([z.string().min(1), z.array(z.string().min(1)).max(100)]) })), async (c) => c.json(await postsOf(listOf(c.req.valid('query').id) ?? [])))
  .get('/threads/:id', id, async (c) => {
    const thread = await call(threadSchema, board, 'thread', [null, c.req.valid('param').id])
    const [linked, sizes] = await Promise.all([linkedIn(thread), sizesIn(thread)])
    return c.json({ thread, linked, sizes })
  })
  .post('/threads', zValidator('json', z.object({ channel: z.string().min(1), text: z.string().trim().min(1), labels: z.record(z.string(), z.string()).optional(), attachments: attachmentIds })), async (c) => {
    const { channel, text, labels, attachments } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'post', [null, channel, { text, ...(labels === undefined ? {} : { labels }), ...(attachments === undefined ? {} : { attachments }) }]))
  })
  .post('/threads/:id/replies', id, zValidator('json', z.object({ text: z.string().trim().min(1), labels: z.record(z.string(), z.string()).optional(), attachments: attachmentIds })), async (c) => {
    const { text, labels, attachments } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'reply', [null, c.req.valid('param').id, { text, ...(labels === undefined ? {} : { labels }), ...(attachments === undefined ? {} : { attachments }) }]))
  })
  .post('/attachments', zValidator('json', z.object({ data: z.string().min(1), name: z.string().trim().min(1), type: z.string().optional() })), async (c) => c.json(await call(attachmentSchema, board, 'upload', [null, c.req.valid('json')])))
  .post('/threads/:id/typing', id, async (c) => {
    await call(z.unknown(), board, 'typing', [null, c.req.valid('param').id])
    return c.json({ ok: true })
  })
  .post('/threads/:id/labels', id, zValidator('json', z.object({ set: z.record(z.string().min(1), z.string()).optional(), unset: z.array(z.string().min(1)).optional() })), async (c) => c.json(await call(ok, board, 'label', [null, c.req.valid('param').id, c.req.valid('json')])))
  .post('/messages/:id/edit', id, zValidator('json', z.object({ text: z.string().trim().min(1) })), async (c) => c.json(await call(ok, board, 'edit', [null, c.req.valid('param').id, c.req.valid('json').text])))
  .post('/messages/:id/react', id, zValidator('json', z.object({ emoji: z.string().min(1), remove: z.boolean().optional() })), async (c) => {
    const { emoji, remove } = c.req.valid('json')
    return c.json(await call(ok, board, 'react', [null, c.req.valid('param').id, emoji, { remove: remove === true }]))
  })
  .get('/attachments/:id', id, async (c) => {
    const file = await call(downloadSchema, board, 'download', [null, c.req.valid('param').id])
    return c.body(Buffer.from(file.data, 'base64'), 200, { 'content-type': file.type || 'application/octet-stream', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`, ...(file.type === 'application/pdf' ? {} : { 'content-security-policy': file.type === 'text/html' ? 'sandbox allow-scripts' : 'sandbox' }), 'x-content-type-options': 'nosniff' })
  })
  .post('/tasks/:id/unblock', id, async (c) => c.json(await call(boardMessageSchema, board, 'tasksUnblock', [null, c.req.valid('param').id])))
  .post('/tasks/:id/assign', id, zValidator('json', z.object({ to: z.string().trim().min(1).nullable() })), async (c) => c.json(await call(boardMessageSchema, board, 'tasksAssign', [null, c.req.valid('param').id, c.req.valid('json').to])))
  .post('/tasks/:id/cancel', id, zValidator('json', z.object({ reason: z.string().trim().min(1) })), async (c) => c.json(await call(boardMessageSchema, board, 'tasksCancel', [null, c.req.valid('param').id, c.req.valid('json').reason])))
