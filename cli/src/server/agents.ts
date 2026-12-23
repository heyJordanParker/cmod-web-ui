import { z } from 'zod'
import { existsSync } from 'node:fs'
import { agentsOfSessions, agentsOfShell, shellRestSchema, shellRowSchema, type Agents, type Branch, type ShellRest, type ShellRow } from '../shared/agents.js'
import { reordered, type Move } from '../shared/project-sections.js'
import type { ServerEvent } from '../shared/schemas.js'
import { liveSessions } from './live.js'

const shellMessageSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('snapshot'), rows: z.array(shellRowSchema), rest: shellRestSchema }),
  z.object({ t: z.literal('patch'), rows: z.array(shellRowSchema), removed: z.array(z.string()), rest: shellRestSchema.optional() }),
  z.object({ t: z.literal('answer') }),
])

const addressSchema = z.object({ url: z.string(), token: z.string() })

const rows = new Map<string, ShellRow>()

let rest: ShellRest | undefined

let isFollowing = false

let waiting: (() => void)[] = []

const answered = () => {
  for (const done of waiting) done()
  waiting = []
}

const retryMs = 5_000

const tellMs = 1_000

let toldAt = 0

let isTelling = false

function soon(tell: (event: ServerEvent) => void): void {
  if (isTelling) return
  isTelling = true
  setTimeout(
    () => {
      isTelling = false
      toldAt = Date.now()
      tell({ type: 'agents' })
    },
    Math.max(0, toldAt + tellMs - Date.now()),
  )
}

/** Shows these writes in the rows before the shell sends them, so the read after each write holds it. */
export function noteAgentVisit(id: string, at: string): void {
  const row = rows.get(id)
  if (row !== undefined) rows.set(id, { ...row, visitedAt: at })
}

export function noteProjectOrder({ projects, before }: Move): void {
  if (rest !== undefined) rest = { ...rest, projectOrder: reordered(rest.projectOrder, { projects, before }) }
}

async function shellAddress(): Promise<z.infer<typeof addressSchema> | undefined> {
  const shell = Bun.spawn(['anyhost', 'shell'], { stdout: 'pipe', stderr: 'ignore' })
  const [printed, code] = await Promise.all([new Response(shell.stdout).text(), shell.exited])
  if (code !== 0) return undefined
  const parsed = addressSchema.safeParse(JSON.parse(printed))
  return parsed.success ? parsed.data : undefined
}

export async function followAgents(tell: (event: ServerEvent) => void): Promise<void> {
  if (isFollowing) return
  isFollowing = true
  const address = await shellAddress().catch(() => undefined)
  if (address === undefined) {
    isFollowing = false
    answered()
    return
  }
  const opened = new WebSocket(`${address.url}?token=${encodeURIComponent(address.token)}`)
  opened.addEventListener('message', (event) => {
    const message = shellMessageSchema.safeParse(JSON.parse(String(event.data)))
    if (!message.success) return console.error(`cmod-web-ui read an anyhost shell message it does not know: ${message.error.message}`)
    if (message.data.t === 'answer') return
    if (message.data.t === 'snapshot') rows.clear()
    else for (const id of message.data.removed) rows.delete(id)
    for (const row of message.data.rows) rows.set(row.id, row)
    rest = message.data.rest ?? rest
    answered()
    opened.send(JSON.stringify({ t: 'ready' }))
    soon(tell)
  })
  opened.addEventListener('close', () => {
    isFollowing = false
    rest = undefined
    rows.clear()
    answered()
    soon(tell)
    setTimeout(() => void followAgents(tell), retryMs)
  })
}

const branchMs = 30_000

const branches = new Map<string, { readonly at: number; readonly branch: Promise<Branch> }>()

async function readBranch(folder: string): Promise<Branch> {
  if (!existsSync(folder)) return { branch: '', isGone: true }
  const git = Bun.spawn(['git', '-C', folder, 'branch', '--show-current'], { stdout: 'pipe', stderr: 'ignore' })
  const [printed, code] = await Promise.all([new Response(git.stdout).text(), git.exited])
  return { branch: code === 0 ? printed.trim() : '', isGone: false }
}

async function branchesOf(folders: readonly string[]): Promise<ReadonlyMap<string, Branch>> {
  const now = Date.now()
  for (const folder of folders) {
    const known = branches.get(folder)
    if (known === undefined || now - known.at > branchMs) branches.set(folder, { at: now, branch: readBranch(folder) })
  }
  return new Map(await Promise.all(folders.map(async (folder) => [folder, await (branches.get(folder)?.branch ?? readBranch(folder))] as const)))
}

export async function agentsNow(here: string): Promise<Agents> {
  if (isFollowing && rest === undefined) await new Promise<void>((done) => waiting.push(done))
  if (rest === undefined) return agentsOfSessions(await liveSessions(), here)
  const shown = rest
  const hereName = shown.machines.find((machine) => machine.id === shown.here)?.name ?? ''
  const listed = [...rows.values()]
  const folders = [...new Set(listed.filter((row) => (row.holder || row.machine) === hereName && row.repo !== '' && row.parent === '' && row.instance === '' && !row.deleted).map((row) => (row.repoFolder === '' ? row.cwd : row.cwd.slice(0, -(row.repoFolder.length + 1)))))]
  const known = await branchesOf(folders)
  return agentsOfShell(listed, shown, Date.now(), (machine, folder) => (machine === hereName ? known.get(folder) : undefined))
}
