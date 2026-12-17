import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { boardMessageSchema, downloadSchema, filtersSchema, inboxPageSchema, sidebarSchema, tasksSchema, threadSchema, threadsSchema, type Channel, type ReadMark, type Task } from '../../shared/board.js'
import { conditionOf, isTaskWord, taskPrefix } from '../../shared/filter.js'
import { call, callHere } from '../cmod.js'
import { saveFilters, savedFilters } from '../filters.js'
import { tell } from '../live.js'

const board = 'cmod/Board'

const ok = z.looseObject({ ok: z.literal(true) })

const id = zValidator('param', z.object({ id: z.string().min(1) }))

const labelQuery = z.union([z.string().min(1), z.array(z.string().min(1))]).optional()

const listOf = (given: string | string[] | undefined) => (given === undefined ? undefined : Array.isArray(given) ? given : [given])

type Threads = z.infer<typeof threadsSchema>

async function channels(): Promise<Channel[]> {
  const { threads } = await call(threadsSchema, board, 'threads', [null, { limit: 500 }])
  const byChannel = new Map<string, Channel>()
  for (const { message, last } of threads) {
    const at = last?.createdAt ?? message.createdAt
    const known = byChannel.get(message.channel) ?? { channel: message.channel, threads: 0, at }
    byChannel.set(message.channel, { ...known, threads: known.threads + 1, at: at > known.at ? at : known.at })
  }
  return [...byChannel.values()].sort((a, b) => b.at.localeCompare(a.at))
}

const activity = (each: Threads['threads'][number]) => (each.last ?? each.message).createdAt

function taskValue(task: Task | undefined, field: string): string | undefined {
  const value = (task as Readonly<Record<string, unknown>> | undefined)?.[field]
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value !== null && typeof (value as { readonly kind?: unknown }).kind === 'string') return (value as { readonly kind: string }).kind
  return undefined
}

async function threadsIn(channels: readonly string[], words: readonly string[]): Promise<Threads> {
  const label = words.filter((word) => !isTaskWord(word))
  const tasks = words.filter(isTaskWord).map(conditionOf)
  const filter = { limit: 500, ...(label.length === 0 ? {} : { label }) }
  const listed = async (channel: string | undefined): Promise<Threads> => {
    const scope = channel === undefined ? {} : { channel }
    if (tasks.length === 0) return call(threadsSchema, board, 'threads', [null, { ...filter, ...scope }])
    const page = await call(tasksSchema, board, 'tasksList', [null, { ...filter, ...scope }])
    return { threads: page.tasks.map((message) => ({ message, replies: 0, last: null })), older: null }
  }
  const pages = await Promise.all(channels.length === 0 ? [listed(undefined)] : channels.map(listed))
  const unreached = [...new Set(pages.flatMap((page) => page.unreached ?? []))]
  return {
    threads: pages
      .flatMap((page) => page.threads)
      .filter(({ message }) => tasks.every((condition) => condition.test(taskValue(message.task, condition.key.slice(taskPrefix.length)))))
      .sort((a, b) => activity(a).localeCompare(activity(b))),
    older: pages.find((page) => page.older !== null)?.older ?? null,
    ...(unreached.length === 0 ? {} : { unreached }),
  }
}

async function readMarks(): Promise<ReadMark[]> {
  const marks: ReadMark[] = []
  for (let before: string | undefined, page = 0; page < 10; page++) {
    const listed = await call(inboxPageSchema, board, 'inboxItems', [null, { limit: 500, ...(before === undefined ? {} : { before }) }])
    marks.push(...listed.items.map((item) => ({ thread: item.thread, channel: item.first?.channel ?? '', unread: item.unread, snoozed: item.snoozed })))
    if (listed.older === null) break
    before = listed.older
  }
  return marks
}

const readMark = z.looseObject({ id: z.string() })

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

export const boardRoute = new Hono()
  .get('/sidebar', async (c) => c.json(sidebarSchema.parse((await callHere(z.unknown(), keyValue, 'get', [store, 'sidebar'])) ?? { sections: [] })))
  .put('/sidebar', zValidator('json', sidebarSchema), async (c) => {
    await callHere(z.unknown(), keyValue, 'set', [store, 'sidebar', c.req.valid('json')])
    return c.json({ ok: true })
  })
  .get('/inbox', async (c) => c.json(await readMarks()))
  .post('/inbox/:id/read', id, async (c) => c.json(await call(readMark, board, 'inboxMark', [null, c.req.valid('param').id])))
  .post('/inbox/:id/unread', id, async (c) => c.json(await call(readMark, board, 'inboxMark', [null, c.req.valid('param').id, { unread: true }])))
  .post('/inbox/:id/snooze', id, zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await call(readMark, board, 'inboxSnooze', [null, c.req.valid('param').id, c.req.valid('json').until])))
  .get('/channels', async (c) => c.json(await channels()))
  .get('/threads', zValidator('query', z.object({ channel: labelQuery, label: labelQuery })), async (c) => {
    const { channel, label } = c.req.valid('query')
    return c.json(await threadsIn(listOf(channel) ?? [], listOf(label) ?? []))
  })
  .get('/filters', async (c) => c.json(await savedFilters()))
  .put('/filters', zValidator('json', filtersSchema), async (c) => {
    await saveFilters(c.req.valid('json'))
    tell({ type: 'filters' })
    return c.json({ ok: true })
  })
  .get('/threads/:id', id, async (c) => c.json(await call(threadSchema, board, 'thread', [null, c.req.valid('param').id])))
  .post('/threads', zValidator('json', z.object({ channel: z.string().min(1), text: z.string().trim().min(1), labels: z.record(z.string(), z.string()).optional() })), async (c) => {
    const { channel, text, labels } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'post', [null, channel, { text, ...(labels === undefined ? {} : { labels }) }]))
  })
  .post('/threads/:id/replies', id, zValidator('json', z.object({ text: z.string().trim().min(1), labels: z.record(z.string(), z.string()).optional() })), async (c) => {
    const { text, labels } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'reply', [null, c.req.valid('param').id, { text, ...(labels === undefined ? {} : { labels }) }]))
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
  .post('/tasks/:id/cancel', id, zValidator('json', z.object({ reason: z.string().trim().min(1) })), async (c) => c.json(await call(boardMessageSchema, board, 'tasksCancel', [null, c.req.valid('param').id, c.req.valid('json').reason])))
