import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { existsSync } from 'node:fs'
import { z } from 'zod'
import { tasksSchema, threadsSchema } from '../../shared/board.js'
import { checkoutsOf, commitCount, commitsOf, finishedCount, isIn, keyOf, shortHash, summed, type AgentRow } from '../../shared/project.js'
import { doneSince, finishedOf } from '../../shared/project-board.js'
import { usageTableSchema } from '../../shared/schemas.js'
import { call, callHere } from '../cmod.js'
import { unreachedDevices } from '../devices.js'
import { liveSessions } from '../live.js'
import { commitCosts, taskCosts, type Shown } from '../costs.js'

const pool = 'oneclaude/Pool'

const waitMs = 2_000

const tasksPage = 500

const keptMs = 30_000

const anyhostList = z.looseObject({ here: z.string(), machines: z.array(z.looseObject({ id: z.string(), name: z.string() })), agents: z.array(z.looseObject({ repo: z.string().nullable().optional(), repoFolder: z.string().nullable().optional(), cwd: z.string().nullable().optional(), machine: z.string().nullable().optional(), deleted: z.boolean().optional() })) })

type Known = { readonly at: number; readonly here: string; readonly rows: readonly AgentRow[] }

let known: Promise<Known> | undefined

async function readAnyhost(): Promise<Known> {
  const run = Bun.spawn(['anyhost', 'list', '--json', '--brief'], { stdout: 'pipe', stderr: 'pipe' })
  const [out, code] = await Promise.all([new Response(run.stdout).text(), run.exited])
  if (code !== 0) throw new Error(`anyhost list failed: ${(await new Response(run.stderr).text()).trim()}`)
  const list = anyhostList.parse(JSON.parse(out))
  const here = list.machines.find((machine) => machine.id === list.here)?.name ?? list.here
  return { at: Date.now(), here, rows: list.agents }
}

async function anyhostNow(): Promise<Known> {
  const held = known === undefined ? undefined : await known.catch(() => undefined)
  if (held === undefined) {
    known = readAnyhost()
    return known
  }
  if (Date.now() - held.at > keptMs) known = readAnyhost().catch(() => held)
  return held
}

export const knowProjects = () => anyhostNow().then(
  () => undefined,
  (error: unknown) => console.error(`cmod-web-ui reads no projects from anyhost: ${error instanceof Error ? error.message : String(error)}`),
)

const worktrees = new Map<string, { readonly at: number; readonly folders: Promise<readonly string[]> }>()

async function readWorktrees(folder: string): Promise<readonly string[]> {
  const run = Bun.spawn(['git', '-C', folder, 'worktree', 'list', '--porcelain'], { stdout: 'pipe', stderr: 'pipe' })
  const [out, code] = await Promise.all([new Response(run.stdout).text(), run.exited])
  return code === 0 ? out.split('\n').filter((line) => line.startsWith('worktree ')).map((line) => line.slice('worktree '.length)) : [folder]
}

function worktreesOf(folder: string): Promise<readonly string[]> {
  const held = worktrees.get(folder)
  if (held !== undefined && Date.now() - held.at < keptMs) return held.folders
  const folders = readWorktrees(folder)
  worktrees.set(folder, { at: Date.now(), folders })
  return folders
}

async function projectOf(owner: string, name: string) {
  const key = `${owner}/${name}`.toLowerCase()
  const [{ here, rows }, sessions] = await Promise.all([anyhostNow(), liveSessions()])
  const open = sessions.filter((session) => (session.device === undefined || session.device.name === here) && keyOf(session.repository) === key).map((session) => session.cwd)
  const known = [...new Set([...checkoutsOf(key, rows, here), ...open])].filter((folder) => existsSync(`${folder}/.git`))
  const checkouts = [...new Set((await Promise.all(known.map(worktreesOf))).flat())].filter((folder) => existsSync(`${folder}/.git`)).sort()
  if (checkouts.length === 0) throw new HTTPException(404, { message: `No checkout of ${key} on this machine.` })
  return { key, name, channel: name, checkouts }
}

const finished = new Set(['completed', 'canceled'])

const lastBoard = new Map<string, { readonly tasks: z.infer<typeof tasksSchema>['tasks']; readonly goals: z.infer<typeof threadsSchema>['threads'] }>()

const within = <Value>(work: Promise<Value>, wait: number) => Promise.race([work.then((value) => ({ value })), Bun.sleep(wait).then(() => undefined)])

export async function workWithin(key: string, read: Promise<readonly [z.infer<typeof tasksSchema>, z.infer<typeof threadsSchema>]>, wait: number) {
  const kept = read.then(([open, goals]) => {
    const board = { tasks: open.tasks.filter((task) => !finished.has(task.task?.state ?? '')), goals: goals.threads.filter(({ message }) => (message.labels['status'] ?? 'done') !== 'done') }
    lastBoard.set(key, board)
    return { board, unreached: [...new Set([...(open.unreached ?? []), ...(goals.unreached ?? [])])] }
  })
  const answered = await within(kept, wait)
  if (answered === undefined) {
    const held = lastBoard.get(key)
    return { tasks: held?.tasks ?? [], goals: held?.goals ?? [], unreached: unreachedDevices(), isLate: true }
  }
  return { ...answered.value.board, unreached: answered.value.unreached, isLate: false }
}


const usageOf = (project: string, by: 'minute' | 'time', period: 'today' | 'yesterday' = 'today') => callHere(usageTableSchema, pool, 'usage', [{ period, by, units: 'tokens', project }])

const isFirstHour = () => new Date().getHours() === 0

const param = zValidator('param', z.object({ owner: z.string().min(1), name: z.string().min(1) }))


/** Every open task of a channel, page by page. */
async function openTasks(channel: string): Promise<z.infer<typeof tasksSchema>> {
  const tasks: z.infer<typeof tasksSchema>['tasks'] = []
  for (let cursor: string | undefined; ; ) {
    const page = await call(tasksSchema, 'cmod/Board', 'tasksList', [null, { channel, limit: tasksPage, ...(cursor === undefined ? {} : { cursor }) }])
    tasks.push(...page.tasks)
    if (page.cursor === null || page.tasks.length < tasksPage) return { ...page, tasks }
    cursor = page.cursor
  }
}

const finishedPage = 500

/** A channel's tasks finished in the past day. A task finished today was active today, so the latest page holds them all. */
const finishedIn = async (channel: string) => doneSince((await call(tasksSchema, 'cmod/Board', 'tasksList', [null, { channel, state: 'completed', latest: true, limit: finishedPage }])).tasks, Date.now())

const logsIn = (checkouts: readonly string[], format: string) =>
  Promise.all(
    checkouts.map(async (folder) => {
      const run = Bun.spawn(['git', '-C', folder, 'log', '--no-merges', `-${commitCount}`, `--format=${format}`], { stdout: 'pipe', stderr: 'pipe' })
      const [out, code] = await Promise.all([new Response(run.stdout).text(), run.exited])
      if (code !== 0) console.error(`cmod-web-ui could not read git log in ${folder}: ${(await new Response(run.stderr).text()).trim()}`)
      return code === 0 ? out : ''
    }),
  )

const commitsIn = async (checkouts: readonly string[]) => commitsOf(await logsIn(checkouts, '%H%x09%ct%x09%s'), checkouts)

const shownOf = (each: readonly Shown[]): Shown | undefined => (each.length === 0 ? undefined : { from: Math.min(...each.map(({ from }) => from)), newest: Math.max(...each.map(({ newest }) => newest)) })

/** A rebase moves a commit's own time, and leaves the time it was written. */
async function shownCommits(checkouts: readonly string[]) {
  const [commits, logs] = await Promise.all([commitsIn(checkouts), logsIn(checkouts, '%H%x09%at')])
  const written = new Map(logs.flatMap((log) => log.trim().split('\n')).map((line) => [shortHash(line), Number(line.split('\t')[1]) * 1000]))
  return shownOf(commits.map(({ hash, at }) => ({ from: written.get(hash) ?? at, newest: at })))
}

const lastFinished = async (channel: string) => finishedOf((await call(tasksSchema, 'cmod/Board', 'tasksList', [null, { channel, state: 'completed', latest: true, limit: 20 }])).tasks).slice(0, finishedCount)

export const projectsRoute = new Hono()
  .get('/:owner/:name', param, async (c) => c.json(await projectOf(c.req.valid('param').owner, c.req.valid('param').name)))
  .get('/:owner/:name/agents', param, async (c) => {
    const { checkouts } = await projectOf(c.req.valid('param').owner, c.req.valid('param').name)
    const inProject = isIn(checkouts)
    const running = (await liveSessions()).filter((session) => session.isRunning && inProject(session.cwd)).map(({ id, title, device }) => ({ id, title, ...(device === undefined ? {} : { device: device.name }) }))
    return c.json({ running, unreached: unreachedDevices() })
  })
  .get('/:owner/:name/tokens', param, async (c) => {
    const { checkouts } = await projectOf(c.req.valid('param').owner, c.req.valid('param').name)
    const names = checkouts
    const days = isFirstHour() ? (['today', 'yesterday'] as const) : (['today'] as const)
    const [minutes, hours] = await Promise.all([Promise.all(days.flatMap((day) => names.map((each) => usageOf(each, 'minute', day)))), Promise.all(names.map((each) => usageOf(each, 'time')))])
    const tables = (each: readonly (z.infer<typeof usageTableSchema>)[]) => each.flatMap((table) => (table === null ? [] : [table]))
    return c.json({
      minutes: summed(tables(minutes), (row) => ({ at: Date.parse(row.key.replace(' ', 'T')), label: row.label })).sort((a, b) => a.at - b.at),
      hours: summed(tables(hours), (row) => ({ label: row.label })).sort((a, b) => a.label.localeCompare(b.label)),
    })
  })
  .get('/:owner/:name/commits', param, async (c) => {
    return c.json(await commitsIn((await projectOf(c.req.valid('param').owner, c.req.valid('param').name)).checkouts))
  })
  .get('/:owner/:name/work', param, async (c) => {
    const { key, channel } = await projectOf(c.req.valid('param').owner, c.req.valid('param').name)
    const read = Promise.all([openTasks(channel), call(threadsSchema, 'cmod/Board', 'threads', [null, { channel, label: 'status', limit: 20 }])] as const)
    return c.json(await workWithin(key, read, waitMs))
  })
  .get('/:owner/:name/finished', param, async (c) => c.json(await finishedIn((await projectOf(c.req.valid('param').owner, c.req.valid('param').name)).channel)))
  .get('/:owner/:name/costs', param, async (c) => {
    const { channel, checkouts } = await projectOf(c.req.valid('param').owner, c.req.valid('param').name)
    const [commits, finished] = await Promise.all([shownCommits(checkouts), lastFinished(channel)])
    return c.json({ commits: commitCosts(channel, commits), finished, tasks: taskCosts(channel, shownOf(finished.map(({ message, at }) => ({ from: Date.parse(message.createdAt), newest: Date.parse(at) })))) })
  })
