import { existsSync, readFileSync, statSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type { AgentLook, Look, Looks } from '../shared/looks.js'
import { projectOf, rolesIn, type Role } from '../shared/roles.js'
import { call, callHere, hereId, providersOf } from './cmod.js'

const workersSchema = z.array(z.looseObject({ id: z.string(), agent: z.string().optional(), agentType: z.string().optional(), project: z.string(), cwd: z.string(), repository: z.string().optional(), lastAt: z.string() }))

export type Worker = { readonly id: string; readonly agent?: string | undefined; readonly agentType?: string | undefined; readonly repository?: string | undefined }

const listedSchema = z.looseObject({
  agents: z.array(
    z.looseObject({
      name: z.string(),
      description: z.string(),
      color: z.looseObject({ name: z.string() }).nullable(),
      settings: z.looseObject({ icon: z.string().optional().catch(undefined), picture: z.string().optional().catch(undefined) }),
      roles: z.array(z.looseObject({ name: z.string() })).default([]),
      definedBy: z.looseObject({ file: z.looseObject({ path: z.string() }).optional(), folder: z.looseObject({ path: z.string() }).optional() }),
    }),
  ),
})

/** An agent with its files: the one whose header holds its look, and the one with its instructions. Its picture is the name of a file beside them. */
export type AgentFile = AgentLook & { readonly header: string; readonly instructions: string; readonly roles: readonly string[] }

/** The project's main checkout, whichever of its worktrees the folder is in. A worktree's `.git` is a file that names the main one. */
function mainCheckoutOf(folder: string): string | undefined {
  if (!folder.startsWith('/') || !existsSync(folder)) return undefined
  for (let at = folder; at !== '/'; at = dirname(at)) {
    const found = statSync(join(at, '.git'), { throwIfNoEntry: false })
    if (found === undefined) continue
    return found.isDirectory() ? at : /^gitdir: (.+)\/\.git\/worktrees\//.exec(readFileSync(join(at, '.git'), 'utf8'))?.[1]
  }
  return undefined
}

type Placed = Worker & { readonly project: string; readonly cwd: string }

/** The main checkout on this computer of each repository its sessions worked in. */
export function checkoutsOf(workers: readonly Placed[]): ReadonlyMap<string, string> {
  const folders = new Set(workers.flatMap((each) => [each.cwd, each.project]))
  const checkouts = new Map([...folders].map((folder) => [folder, mainCheckoutOf(folder)] as const))
  return new Map(
    workers.flatMap(({ repository, cwd, project }) => {
      const folder = checkouts.get(cwd) ?? checkouts.get(project)
      return folder === undefined || repository === undefined || !folder.toLowerCase().endsWith(`/${repository.split('/').at(-1)?.toLowerCase()}`) ? [] : [[repository, folder] as const]
    }),
  )
}

/** The agents of one checkout. One whose file is outside of it is every project's, and a plugin's is nobody's to change. */
export async function agentsIn(repository: string, folder: string, answer: unknown): Promise<AgentFile[]> {
  const listed = listedSchema.parse(answer).agents.flatMap((each) => {
    const { file, folder: own } = each.definedBy
    const header = file?.path ?? (own === undefined ? undefined : join(own.path, 'AGENT.md'))
    if (header === undefined || header.includes('/plugins/') || !existsSync(header)) return []
    const apart = join(dirname(header), 'INSTRUCTIONS.md')
    return [{ ...each, header, instructions: own !== undefined && existsSync(apart) ? apart : header }]
  })
  return Promise.all(
    listed.map(async ({ name, description, color, settings, roles, header, instructions }) => ({
      name,
      description: description.replace(/\s+/g, ' ').trim(),
      project: header.startsWith(`${folder}/`) ? projectOf(repository) : null,
      color: color?.name ?? null,
      icon: settings.icon ?? null,
      picture: settings.picture ?? null,
      roles: roles.map((role) => role.name),
      header: await realpath(header),
      instructions: await realpath(instructions),
    })),
  )
}

/** The agent this session runs as: its project's own, and else the one every project shares. */
export function agentOf(agents: readonly AgentLook[], { agentType, repository }: Worker): number {
  if (agentType === undefined) return -1
  const own = agents.findIndex((each) => each.name === agentType && each.project !== null && each.project === projectOf(repository ?? ''))
  return own === -1 ? agents.findIndex((each) => each.name === agentType && each.project === null) : own
}

export function authorsOf(agents: readonly AgentLook[], workers: readonly Worker[]): Record<string, number> {
  return Object.fromEntries(
    workers.flatMap((each) => {
      const at = agentOf(agents, each)
      return at === -1 ? [] : [[each.id.slice(0, 8), at] as const, ...(each.agent === undefined ? [] : [[each.agent, at] as const])]
    }),
  )
}

const everySession = { everyProject: true }

/** The sessions of every computer, the one that worked last at the end, so an agent looks as it did last. */
async function readWorkers() {
  const [providers, here] = await Promise.all([providersOf('cmod/Sessions'), hereId()])
  const [own, ...others] = await Promise.all([
    call(workersSchema, 'cmod/Sessions', 'sessions', [everySession]),
    ...providers
      .filter((each) => each.mod === 'cmod' && each.device.id !== here)
      .map(async (each) => {
        try {
          return workersSchema.parse(await (each['sessions'] as (scope: typeof everySession) => Promise<unknown>)(everySession))
        } catch (error) {
          console.error(`cmod-web-ui could not read which agents ran on ${each.device.name}: ${error instanceof Error ? error.message : String(error)}`)
          return []
        }
      }),
  ])
  return { own, every: [...own, ...others.flat()].toSorted((a, b) => a.lastAt.localeCompare(b.lastAt)) }
}

type Read = { readonly agents: readonly AgentFile[]; readonly authors: Record<string, number>; readonly roles: readonly Role[]; readonly checkouts: ReadonlyMap<string, string>; readonly projects: ReadonlySet<string>; readonly changedAt: string }

const changedAt = (agents: readonly AgentFile[]) => agents.map(({ header }) => statSync(header, { throwIfNoEntry: false })?.mtimeMs ?? 0).join()

/** Every agent with a file on this computer, each read from its project's main checkout alone. */
async function read(): Promise<Read> {
  const { own, every } = await readWorkers()
  const checkouts = checkoutsOf(own)
  const agents: AgentFile[] = []
  const listOf = (folder: string) => callHere(z.unknown(), 'cmod/Agents', 'list', [folder])
  const [shared, answers] = await Promise.all([listOf(homedir()), Promise.all([...checkouts].map(async ([repository, folder]) => ({ repository, folder, answer: await listOf(folder) })))])
  const lists = await Promise.all(answers.map(({ repository, folder, answer }) => agentsIn(repository, folder, answer)))
  for (const agent of lists.flat()) if (!agents.some((each) => each.header === agent.header)) agents.push(agent)
  return { agents, authors: authorsOf(agents, every), roles: rolesIn(shared, answers.map(({ repository, answer }) => ({ project: projectOf(repository), answer })), agents), checkouts, projects: new Set([...checkouts.keys()].map(projectOf)), changedAt: changedAt(agents) }
}

let held: Read | undefined

let reading: Promise<Read> | undefined

/** Something changed while the files were read, so what comes of that read may be old. */
let isLate = false

let onChanged: () => void = () => undefined

const shownOf = ({ agents, authors, roles, checkouts }: Read) => JSON.stringify([agents, authors, roles, [...checkouts]])

async function readUntilCurrent(): Promise<Read> {
  let next: Read
  do {
    isLate = false
    next = await read()
  } while (isLate)
  const before = held
  held = next
  if (before === undefined || shownOf(before) !== shownOf(next)) onChanged()
  return next
}

const refresh = (): Promise<Read> =>
  (reading ??= readUntilCurrent().finally(() => {
    reading = undefined
  }))

const isBehind = ({ agents, changedAt: at }: Read) => at !== changedAt(agents)

/** Reads the looks again. Whoever asks meanwhile gets the last ones at once, and hears when they changed. */
export function readLooksAgain(changed: () => void = onChanged): void {
  onChanged = changed
  if (reading !== undefined) isLate = true
  else refresh().catch((error: unknown) => console.error(`cmod-web-ui could not read the agents' looks: ${error instanceof Error ? error.message : String(error)}`))
}

/** Holds a look just saved, so nothing is read again for it. */
export function noteLook(saved: AgentFile): void {
  if (reading !== undefined) isLate = true
  if (held === undefined) return
  const agents = held.agents.map((each) => (each.header === saved.header ? saved : each))
  held = { ...held, agents, changedAt: changedAt(agents) }
}

/** The agents as their files are now, for a read or a write of one. */
export const agentFiles = async (): Promise<readonly AgentFile[]> => (held === undefined || isBehind(held) ? await refresh() : held).agents

const pictureTypes: Readonly<Record<string, string>> = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }

/** The picture beside an agent's file, when its header names one that is there. */
export function pictureOf({ header, picture }: Pick<AgentFile, 'header' | 'picture'>): { readonly path: string; readonly type: string; readonly at: number } | undefined {
  const type = /^[\w.-]+\.(\w+)$/.exec(picture ?? '')?.[1]?.toLowerCase()
  const known = type === undefined ? undefined : pictureTypes[type]
  if (picture === null || known === undefined) return undefined
  const path = join(dirname(header), picture)
  const at = statSync(path, { throwIfNoEntry: false })?.mtimeMs
  return at === undefined ? undefined : { path, type: known, at }
}

/** The look as a page draws it, with the address of its picture. A picture saved again has a new one. */
export function shownLook(agent: AgentFile): Look {
  const picture = pictureOf(agent)
  return { color: agent.color, icon: agent.icon, picture: picture === undefined ? null : `/api/instructions/agents/${agent.name}/picture?${new URLSearchParams({ ...(agent.project === null ? {} : { project: agent.project }), at: String(Math.round(picture.at)) })}` }
}

export async function looksNow(): Promise<Looks> {
  if (held !== undefined && isBehind(held) && reading === undefined) readLooksAgain()
  const { agents, authors, checkouts } = held ?? (await refresh())
  return { agents: agents.map((agent) => ({ name: agent.name, description: agent.description, project: agent.project, roles: agent.roles, ...shownLook(agent) })), authors, checkouts: Object.fromEntries(checkouts) }
}

/** Every role, each once: the ones every project shares, then each project's own. */
export const rolesNow = async (): Promise<readonly Role[]> => (held ?? (await refresh())).roles

const seen = new Set<string>()

/** Gives a session that just started its agent's look, and reads every agent again when it works in a project no read has seen. */
export function noticeWorkers(workers: readonly Worker[]): void {
  const fresh = workers.filter((each) => each.agentType !== undefined && !seen.has(`${each.id} ${each.agentType}`))
  for (const each of fresh) seen.add(`${each.id} ${each.agentType}`)
  if (fresh.length === 0 || held === undefined) return
  const { agents, authors, projects } = held
  if (fresh.some((each) => each.repository !== undefined && each.repository !== '' && !projects.has(projectOf(each.repository)))) return readLooksAgain()
  const found = authorsOf(agents, fresh)
  if (Object.entries(found).every(([id, at]) => authors[id] === at)) return
  if (reading !== undefined) isLate = true
  held = { ...held, authors: { ...authors, ...found } }
  onChanged()
}
