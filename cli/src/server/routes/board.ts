import { zValidator } from '../validator.js'
import { Hono } from 'hono'
import { z } from 'zod'
import { HTTPException } from 'hono/http-exception'
import { activityPageSchema, inboxSettingsSchema, levels, threadLevels, boardMessageSchema, downloadSchema, ruleSchema, sidebarSchema, threadSchema, threadsSchema, versionsSchema, type ActivityItem } from '../../shared/board.js'
import { person } from '../../shared/account.js'
import { accountNow } from '../account.js'
import { app, pressed, typed, viewed } from '../callers.js'
import { channels } from '../channels.js'
import { call } from '../cmod.js'
import { keepOwn, ownValue } from '../own.js'
import { answer } from '../held.js'
import { readMarks, readPosts, readThread } from '../marks.js'
import { sizesIn } from '../picture-sizes.js'
import { namesNow } from '../names.js'
import { folderOf } from '../looks.js'
import { linkedIn, postsOf } from '../posts.js'
import { titlesNow } from '../titles.js'
import { threadList, threadsList } from '../../shared/changes.js'
import { labelOf } from '../../shared/labels.js'
import { artifactAnswerSchema, artifactSchema } from '../../shared/artifacts.js'

const board = 'cmod/Board'

const ok = z.looseObject({ ok: z.literal(true) })

const id = zValidator('param', z.object({ id: z.string().min(1) }))

/** The key the page made for a post it draws early. cmod posts a key once, and gives it back on the post's event. */
const postKey = z.string().min(1).max(200).optional()

const attachmentIds = z.array(z.string().min(1)).optional()

/** The questions a post answers. An empty list answers none, and with no list the Board decides by where the post stands. */
const answeredIds = z.array(z.string().min(1)).optional()

const attachmentSchema = z.looseObject({ id: z.string(), name: z.string(), type: z.string(), size: z.number() })

const labelQuery = z.union([z.string().min(1), z.array(z.string().min(1))]).optional()

const listOf = (given: string | string[] | undefined) => (given === undefined ? undefined : Array.isArray(given) ? given : [given])

type Threads = z.infer<typeof threadsSchema>

async function threadsIn(channels: readonly string[], label: readonly string[]): Promise<Threads> {
  const filter = { limit: 500, ...(label.length === 0 ? {} : { label: [...label] }) }
  const pages = await Promise.all((channels.length === 0 ? [undefined] : channels).map((channel) => call(threadsSchema, board, 'threads', [app(), { ...filter, ...(channel === undefined ? {} : { channel }) }])))
  const unreached = [...new Set(pages.flatMap((page) => page.unreached ?? []))]
  return { threads: pages.flatMap((page) => page.threads), older: pages.find((page) => page.older !== null)?.older ?? null, ...(unreached.length === 0 ? {} : { unreached }) }
}

const channelPath = zValidator('param', z.object({ path: z.string().min(1) }))

const channelAnswer = z.looseObject({ path: z.string() })

const readMark = z.looseObject({ id: z.string() })

/** One of the person's lists. The Board says why each thread is in it, at which post, and whether they answered. */
async function activityOf(list: Readonly<Record<string, true>> = {}): Promise<ActivityItem[]> {
  const rows: ActivityItem[] = []
  for (let before: string | undefined; ; ) {
    const page = await call(activityPageSchema, board, 'inboxItems', [app(), { limit: 500, ...list, ...(before === undefined ? {} : { before }) }])
    for (const { thread, first, post, why, question, isUnread, isAnswered, snoozed, saved, cleared } of page.items)
      if (first !== null) rows.push({ thread, first, post, why, label: labelOf(post), since: why === 'question' ? (question?.since ?? null) : null, isUnread, isAnswered, snoozed, saved, cleared, at: post.createdAt })
    if (page.older === null) return rows
    before = page.older
  }
}

/** Every thread that reached the person: waiting, snoozed, or done. */
const allActivity = async (): Promise<ActivityItem[]> => (await Promise.all([activityOf(), activityOf({ snoozed: true }), activityOf({ cleared: true })])).flat()

export const boardRoute = new Hono()
  .get('/sidebar', async (c) => c.json(sidebarSchema.parse((await ownValue('sidebar')) ?? { sections: [] })))
  .put('/sidebar', zValidator('json', sidebarSchema), async (c) => {
    await keepOwn('sidebar', c.req.valid('json'))
    return c.json({ ok: true })
  })
  .get('/names', async (c) => c.json(await namesNow()))
  .get('/titles', async (c) => c.json([...(await titlesNow()).values()]))
  .get('/inbox', async (c) => c.json(await answer('marks', readMarks)))
  .get('/activity', zValidator('query', z.object({ list: z.enum(['all', 'saved', 'snoozed', 'done']).optional() })), async (c) => {
    const { list } = c.req.valid('query')
    if (list === undefined) return c.json(await answer('activity', () => activityOf()))
    return c.json({ at: null, number: null, list: list === 'all' ? await allActivity() : await activityOf({ [list === 'done' ? 'cleared' : list]: true }) })
  })
  .get('/inbox/settings', async (c) => c.json(await call(inboxSettingsSchema, board, 'inboxSettings', [app()])))
  .put('/inbox/level', zValidator('json', z.object({ channel: z.string().min(1), level: z.enum(levels) })), async (c) => {
    const { channel, level } = c.req.valid('json')
    return c.json(await call(z.looseObject({}), board, 'inboxLevel', [pressed(), channel, level]))
  })
  .put('/inbox/:id/level', id, zValidator('json', z.object({ level: z.enum(threadLevels) })), async (c) => c.json(await call(z.looseObject({}), board, 'inboxLevel', [pressed(), c.req.valid('param').id, c.req.valid('json').level])))
  .put('/inbox/pause', zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await call(z.looseObject({}), board, 'inboxPause', [pressed(), c.req.valid('json').until])))
  .post('/inbox/:id/save', id, async (c) => c.json(await call(z.looseObject({}), board, 'inboxSave', [pressed(), c.req.valid('param').id])))
  .post('/inbox/:id/unsave', id, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'inboxUnsave', [pressed(), c.req.valid('param').id])))
  .post('/inbox/read-all', async (c) => c.json(await call(z.looseObject({ marked: z.number() }), board, 'inboxMarkAll', [pressed()])))
  .post('/inbox/:id/done', id, async (c) => {
    await readThread(c.req.valid('param').id)
    return c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'inboxDone', [pressed(), c.req.valid('param').id]))
  })
  .post('/inbox/:id/read', id, async (c) => {
    await call(readMark.nullable(), board, 'inboxMark', [viewed(), c.req.valid('param').id])
    return c.json({ ok: true as const })
  })
  .post('/inbox/:id/unread', id, async (c) => {
    await call(readMark.nullable(), board, 'inboxMark', [pressed(), c.req.valid('param').id, { unread: true }])
    return c.json({ ok: true as const })
  })
  .post('/inbox/:id/snooze', id, zValidator('json', z.object({ until: z.iso.datetime().nullable() })), async (c) => c.json(await call(readMark, board, 'inboxSnooze', [pressed(), c.req.valid('param').id, c.req.valid('json').until])))
  .get('/channels', async (c) => c.json(await channels()))
  .post('/channels', zValidator('json', z.object({ path: z.string().trim().min(1), rules: z.array(ruleSchema).optional() })), async (c) => {
    const { path, rules } = c.req.valid('json')
    const made = await call(z.looseObject({ channel: channelAnswer, created: z.boolean() }), board, 'createChannel', [pressed(), path, rules === undefined ? {} : { rules }])
    if (!made.created) throw new HTTPException(409, { message: `A channel named ${path} already exists.` })
    return c.json(made.channel)
  })
  .post('/channels/:path/rename', channelPath, zValidator('json', z.object({ to: z.string().trim().min(1) })), async (c) => c.json(await call(channelAnswer, board, 'renameChannel', [pressed(), c.req.valid('param').path, c.req.valid('json').to])))
  .post('/channels/:path/archive', channelPath, async (c) => c.json(await call(channelAnswer, board, 'archiveChannel', [pressed(), c.req.valid('param').path])))
  .delete('/channels/:path', channelPath, async (c) => c.json(await call(z.looseObject({ ok: z.literal(true) }), board, 'deleteChannel', [pressed(), c.req.valid('param').path])))
  .post('/directs', zValidator('json', z.union([z.object({ agent: z.string().min(1) }), z.object({ agentType: z.string().min(1), project: z.string().min(1).nullable() })])), async (c) => {
    const given = c.req.valid('json')
    if (!('agent' in given) && accountNow() !== person) throw new HTTPException(403, { message: 'A test user starts no agent.' })
    const direct = 'agent' in given ? given : { agentType: given.agentType, cwd: await folderOf(given.project) }
    return c.json(await call(channelAnswer, board, 'openDirect', [pressed(), direct]))
  })
  .get('/threads', zValidator('query', z.object({ channel: labelQuery, label: labelQuery })), async (c) => {
    const { channel, label } = c.req.valid('query')
    const [channels, labels] = [listOf(channel) ?? [], listOf(label) ?? []]
    return c.json(await answer(threadsList(channels, labels), () => threadsIn(channels, labels)))
  })
  .get('/messages/:id/versions', id, async (c) => c.json(await call(versionsSchema, board, 'versions', [c.req.valid('param').id])))
  .get('/posts', zValidator('query', z.object({ id: z.union([z.string().min(1), z.array(z.string().min(1)).max(100)]) })), async (c) => c.json(await postsOf(listOf(c.req.valid('query').id) ?? [])))
  .get('/threads/:id', id, async (c) => {
    const { id } = c.req.valid('param')
    const { at, number, list } = await answer(threadList(id), async () => {
      const thread = await call(threadSchema, board, 'thread', [app(), id])
      const [linked, sizes] = await Promise.all([linkedIn(thread), sizesIn(thread)])
      return { ...thread, linked, sizes }
    })
    const { linked, ...thread } = list
    return c.json({ at, number, thread, linked, sizes: list.sizes })
  })
  .post('/threads/:id/read', id, zValidator('json', z.object({ posts: z.array(z.string().min(1)).min(1) })), async (c) => {
    await readPosts(c.req.valid('json').posts)
    return c.json({ ok: true })
  })
  .post('/threads', zValidator('json', z.object({ channel: z.string().min(1), text: z.string().trim().min(1), answers: answeredIds, labels: z.record(z.string(), z.string()).optional(), attachments: attachmentIds, key: postKey })), async (c) => {
    const { channel, text, answers, labels, attachments, key } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'post', [typed(), channel, { text, ...(answers === undefined ? {} : { answers }), ...(labels === undefined ? {} : { labels }), ...(attachments === undefined ? {} : { attachments }), ...(key === undefined ? {} : { id: key }) }]))
  })
  .post('/threads/:id/replies', id, zValidator('json', z.object({ text: z.string().trim().min(1), answers: answeredIds, labels: z.record(z.string(), z.string()).optional(), attachments: attachmentIds, key: postKey })), async (c) => {
    const { text, answers, labels, attachments, key } = c.req.valid('json')
    return c.json(await call(boardMessageSchema, board, 'reply', [typed(), c.req.valid('param').id, { text, ...(answers === undefined ? {} : { answers }), ...(labels === undefined ? {} : { labels }), ...(attachments === undefined ? {} : { attachments }), ...(key === undefined ? {} : { id: key }) }]))
  })
  .post('/attachments', zValidator('json', z.object({ data: z.string().min(1), name: z.string().trim().min(1), type: z.string().optional() })), async (c) => c.json(await call(attachmentSchema, board, 'upload', [pressed(), c.req.valid('json')])))
  .post('/threads/:id/typing', id, async (c) => {
    await call(z.unknown(), board, 'typing', [typed(), c.req.valid('param').id])
    return c.json({ ok: true })
  })
  .post('/threads/:id/labels', id, zValidator('json', z.object({ set: z.record(z.string().min(1), z.string()).optional(), unset: z.array(z.string().min(1)).optional() })), async (c) => c.json(await call(ok, board, 'label', [pressed(), c.req.valid('param').id, c.req.valid('json')])))
  .post('/messages/:id/edit', id, zValidator('json', z.object({ text: z.string().trim().min(1) })), async (c) => c.json(await call(ok, board, 'edit', [typed(), c.req.valid('param').id, c.req.valid('json').text])))
  .post('/messages/:id/react', id, zValidator('json', z.object({ emoji: z.string().min(1), remove: z.boolean().optional() })), async (c) => {
    const { emoji, remove } = c.req.valid('json')
    return c.json(await call(ok, board, 'react', [pressed(), c.req.valid('param').id, emoji, { remove: remove === true }]))
  })
  .get('/artifacts/:id', id, zValidator('query', z.object({ version: z.coerce.number().int().positive().optional() })), async (c) => {
    const { version } = c.req.valid('query')
    return c.json(await call(artifactSchema, board, 'artifactRead', [app(), c.req.valid('param').id, ...(version === undefined ? [] : [{ version }])]))
  })
  .get('/artifacts/:id/answers', id, async (c) => c.json((await call(z.array(artifactAnswerSchema), board, 'artifactAnswers', [app(), c.req.valid('param').id])).filter(({ by }) => by.kind === 'person')))
  .post('/artifacts/:id/answers/:place', zValidator('param', z.object({ id: z.string().min(1), place: z.string().min(1) })), zValidator('json', z.object({ key: z.string().min(1).max(200), version: z.number().int().positive(), text: z.string().trim().min(1), items: z.record(z.string(), z.string()) })), async (c) => {
    const { id, place } = c.req.valid('param')
    const { key, ...given } = c.req.valid('json')
    return c.json(await call(artifactAnswerSchema, board, 'artifactAnswer', [pressed(), id, { id: key, ...given, on: place.startsWith('th_') ? { post: place } : { session: place } }]))
  })
  .get('/attachments/:id', id, async (c) => {
    const file = await call(downloadSchema, board, 'download', [app(), c.req.valid('param').id])
    return c.body(Buffer.from(file.data, 'base64'), 200, { 'content-type': file.type || 'application/octet-stream', 'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`, ...(file.type === 'application/pdf' ? {} : { 'content-security-policy': file.type === 'text/html' ? 'sandbox allow-scripts' : 'sandbox' }), 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=31536000, immutable' })
  })
  .post('/tasks/:id/unblock', id, async (c) => c.json(await call(boardMessageSchema, board, 'tasksUnblock', [pressed(), c.req.valid('param').id])))
  .post('/tasks/:id/assign', id, zValidator('json', z.object({ to: z.string().trim().min(1).nullable() })), async (c) => c.json(await call(boardMessageSchema, board, 'tasksAssign', [pressed(), c.req.valid('param').id, c.req.valid('json').to])))
  .post('/threads/:id/close', id, zValidator('json', z.object({ as: z.enum(['completed', 'canceled']) })), async (c) => c.json(await call(boardMessageSchema, board, c.req.valid('json').as === 'completed' ? 'tasksComplete' : 'tasksCancel', [pressed(), c.req.valid('param').id])))
  .post('/threads/:id/reopen', id, async (c) => c.json(await call(boardMessageSchema, board, 'tasksReopen', [pressed(), c.req.valid('param').id])))
