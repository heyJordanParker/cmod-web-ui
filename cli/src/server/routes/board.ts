import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { boardMessageSchema, tasksSchema, threadSchema, threadsSchema, type Channel } from '../../shared/board.js'
import { call } from '../cmod.js'

const board = 'cmod/Board'

const ok = z.looseObject({ ok: z.literal(true) })

const id = zValidator('param', z.object({ id: z.string().min(1) }))

const labelQuery = z.union([z.string(), z.array(z.string())]).optional()

const labelsOf = (label: string | string[] | undefined) => (label === undefined ? undefined : Array.isArray(label) ? label : [label])

const isInboxChannel = (channel: string) => channel.startsWith('inbox:')

async function channels(): Promise<Channel[]> {
  const [{ threads }, { tasks }] = await Promise.all([call(threadsSchema, board, 'threads', [null, { limit: 500 }]), call(tasksSchema, board, 'tasksList', [null, { limit: 500 }])])
  const byChannel = new Map<string, Channel>()
  for (const { message, last } of threads) {
    if (isInboxChannel(message.channel)) continue
    const at = last?.createdAt ?? message.createdAt
    const known = byChannel.get(message.channel) ?? { channel: message.channel, threads: 0, open: 0, waiting: 0, at }
    byChannel.set(message.channel, { ...known, threads: known.threads + 1, at: at > known.at ? at : known.at })
  }
  for (const task of tasks) {
    const known = byChannel.get(task.channel) ?? { channel: task.channel, threads: 0, open: 0, waiting: 0, at: task.createdAt }
    byChannel.set(task.channel, { ...known, open: known.open + 1, waiting: known.waiting + (task.task?.state === 'blocked' && task.task.blocked?.kind === 'jordan' ? 1 : 0) })
  }
  return [...byChannel.values()].sort((a, b) => b.at.localeCompare(a.at))
}

export const boardRoute = new Hono()
  .get('/channels', async (c) => c.json(await channels()))
  .get('/threads', zValidator('query', z.object({ channel: z.string().min(1).optional(), label: labelQuery, before: z.string().optional() })), async (c) => {
    const { channel, label, before } = c.req.valid('query')
    const labels = labelsOf(label)
    return c.json(await call(threadsSchema, board, 'threads', [null, { limit: 200, ...(channel === undefined ? {} : { channel }), ...(labels === undefined ? {} : { label: labels }), ...(before === undefined ? {} : { before }) }]))
  })
  .get('/tasks', zValidator('query', z.object({ channel: z.string().min(1).optional(), state: z.string().min(1).optional() })), async (c) => {
    const { channel, state } = c.req.valid('query')
    return c.json(await call(tasksSchema, board, 'tasksList', [null, { limit: 500, ...(channel === undefined ? {} : { channel }), ...(state === undefined ? {} : { state }) }]))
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
  .post('/tasks/:id/unblock', id, async (c) => c.json(await call(boardMessageSchema, board, 'tasksUnblock', [null, c.req.valid('param').id])))
  .post('/tasks/:id/cancel', id, zValidator('json', z.object({ reason: z.string().trim().min(1) })), async (c) => c.json(await call(boardMessageSchema, board, 'tasksCancel', [null, c.req.valid('param').id, c.req.valid('json').reason])))
