import { z } from 'zod'
import { rowOf } from './rows.js'
import type { Session } from './schemas.js'

export const agentStates = ['blocked', 'done', 'working', 'tasks', 'idle'] as const

export type AgentState = (typeof agentStates)[number]

export const shelves = ['pinned', 'active', 'working', 'snoozed', 'settled', 'deleted'] as const

export type Shelf = (typeof shelves)[number]

export const openShelves: ReadonlySet<Shelf> = new Set(['pinned', 'active', 'working'])

export const agentSchema = z.object({
  id: z.string(),
  title: z.string(),
  project: z.string(),
  checkout: z.string(),
  branch: z.string(),
  machine: z.string(),
  isRemote: z.boolean(),
  isOffline: z.boolean(),
  state: z.enum(agentStates),
  since: z.string(),
  shelf: z.enum(shelves).nullable(),
  lastSaid: z.string(),
  at: z.string(),
  snoozedUntil: z.string(),
  pinnedAt: z.string(),
  isUnread: z.boolean(),
  harness: z.string(),
  parent: z.string(),
  resting: z.number(),
})

export type Agent = z.infer<typeof agentSchema>

export const projectSchema = z.object({ key: z.string(), name: z.string(), checkouts: z.array(z.object({ machine: z.string(), folder: z.string(), branch: z.string() })) })

export const agentsSchema = z.object({ agents: z.array(agentSchema), projects: z.array(projectSchema), pinOrder: z.array(z.string()), source: z.enum(['anyhost', 'cmod']) })

export type Agents = z.infer<typeof agentsSchema>

export const noProject = 'none'

const freshMs = 48 * 3_600_000

const acronyms = new Set(['API', 'CLI', 'CSS', 'HTML', 'JS', 'JSON', 'MCP', 'PHP', 'SDK', 'SQL', 'TS', 'UI', 'URL', 'AI', 'CI', 'DB', 'ID', 'IO'])

export const prettyName = (name: string): string =>
  name
    .split(/[-_.\s]+|(?<=[\p{Ll}\p{N}])(?=\p{Lu})/u)
    .filter(Boolean)
    .map((word) => (acronyms.has(word.toUpperCase()) ? word.toUpperCase() : `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`))
    .join(' ')

export const repoKeyOf = (repo: string): string => (repo === '' ? noProject : repo.replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/').toLowerCase())

const repoNameOf = (repo: string): string => repo.replace(/\.git$/, '').split(/[/:]/).at(-1) ?? repo

const isAfter = (at: string, than: string): boolean => at !== '' && than !== '' && Date.parse(at) > Date.parse(than)

const isFuture = (at: string, now: number): boolean => at !== '' && Date.parse(at) > now

export const shellRowSchema = z.looseObject({
  id: z.string(),
  tool: z.string(),
  title: z.string(),
  cwd: z.string(),
  repo: z.string(),
  repoFolder: z.string(),
  machine: z.string(),
  holder: z.string(),
  lastSaid: z.string(),
  lastActivity: z.string(),
  status: z.string(),
  statusSince: z.string(),
  background: z.boolean(),
  state: z.string(),
  stateSince: z.string(),
  snoozedUntil: z.string(),
  visitedAt: z.string(),
  deleted: z.boolean(),
  parent: z.string(),
  instance: z.string(),
  rule: z.looseObject({ list: z.string() }).nullable().optional(),
  pinned: z.string(),
  restingChildren: z.number(),
})

export type ShellRow = z.infer<typeof shellRowSchema>

export const shellRestSchema = z.looseObject({
  here: z.string(),
  machines: z.array(z.looseObject({ id: z.string(), name: z.string(), connected: z.boolean().optional() })),
  projectNames: z.record(z.string(), z.string()),
  projectOrder: z.array(z.string()),
  pinOrder: z.array(z.string()),
})

export type ShellRest = z.infer<typeof shellRestSchema>

function stateOf(row: ShellRow, now: number): AgentState {
  if (row.status === 'waiting') return 'blocked'
  if (row.status === 'working') return 'working'
  if (row.background) return 'tasks'
  return now - Date.parse(row.lastActivity) < freshMs ? 'done' : 'idle'
}

function shelfOf(row: ShellRow, now: number, state: AgentState): Shelf | null {
  if (row.deleted || row.state === 'deleted') return 'deleted'
  if (row.state === 'archived' || row.state === 'purged') return null
  if ((row.rule?.list ?? 'inbox') !== 'inbox') return state === 'blocked' ? 'active' : null
  if (row.state === 'snoozed' || isFuture(row.snoozedUntil, now)) return 'snoozed'
  if (row.state === 'settled') return 'settled'
  if (row.pinned !== '') return 'pinned'
  if (row.state === 'working') return 'working'
  return 'active'
}

const checkoutOf = (row: ShellRow): string => (row.repoFolder === '' ? row.cwd : row.cwd.slice(0, -(row.repoFolder.length + 1)))

export type Branch = { readonly branch: string; readonly isGone: boolean }

export function agentsOfShell(rows: readonly ShellRow[], rest: ShellRest, now: number, branchOf: (machine: string, folder: string) => Branch | undefined = () => undefined): Agents {
  const here = rest.machines.find((machine) => machine.id === rest.here)?.name ?? ''
  const connected = new Set(rest.machines.filter((machine) => machine.connected !== false).map((machine) => machine.name))
  const names = new Map<string, string>()
  const checkouts = new Map<string, Map<string, { readonly machine: string; readonly folder: string; readonly branch: string }>>()
  const byId = new Map(rows.map((row) => [row.id, row]))
  const listedChild = (row: ShellRow) => !row.deleted && (row.state === 'working' || row.state === 'inbox')
  const claimedOf = (row: ShellRow) => {
    const parent = row.parent || row.instance
    const held = byId.get(parent)
    return row.parent !== '' && parent === row.parent && row.instance === '' && row.repo !== '' && row.repo !== held?.repo ? '' : parent
  }
  const parentOf = (row: ShellRow) => {
    const parent = claimedOf(row)
    return byId.has(parent) ? parent : ''
  }
  const resting = new Map<string, number>()
  for (const row of rows) {
    const parent = parentOf(row)
    if (parent !== '' && !listedChild(row)) resting.set(parent, (resting.get(parent) ?? 0) + 1)
  }
  const agents = rows.filter((row) => parentOf(row) === '' || listedChild(row)).map((row): Agent => {
    const project = repoKeyOf(row.repo)
    const machine = row.holder || row.machine
    const state = stateOf(row, now)
    const parent = parentOf(row)
    if (!names.has(project)) names.set(project, project === noProject ? 'No project' : (rest.projectNames[project] ?? prettyName(repoNameOf(row.repo))))
    const checkout = checkoutOf(row)
    const isOrphan = parent === '' && claimedOf(row) !== ''
    const shelf = parent !== '' ? null : isOrphan ? (state === 'blocked' ? 'active' : null) : shelfOf(row, now, state)
    const branch = branchOf(machine, checkout)
    if (shelf !== null && shelf !== 'deleted' && project !== noProject && branch?.isGone !== true) {
      const known = checkouts.get(project) ?? new Map()
      known.set(`${machine}\0${checkout}`, { machine, folder: checkout, branch: branch?.branch ?? '' })
      checkouts.set(project, known)
    }
    return {
      id: row.id,
      title: row.title || row.id.slice(0, 8),
      project,
      checkout,
      branch: branch?.branch ?? '',
      machine,
      isRemote: machine !== here,
      isOffline: machine !== here && !connected.has(machine),
      state,
      since: state === 'blocked' || state === 'working' || state === 'tasks' ? row.statusSince || row.lastActivity : row.lastActivity,
      shelf,
      lastSaid: row.lastSaid,
      at: row.lastActivity,
      snoozedUntil: row.snoozedUntil,
      pinnedAt: row.pinned,
      isUnread: isAfter(row.lastActivity, row.visitedAt),
      harness: row.tool,
      parent,
      resting: row.restingChildren + (resting.get(row.id) ?? 0),
    }
  })
  const newest = new Map<string, string>()
  for (const agent of agents) if (agent.shelf !== null && agent.shelf !== 'deleted' && agent.at > (newest.get(agent.project) ?? '')) newest.set(agent.project, agent.at)
  const placeOf = (key: string) => (key === noProject ? Infinity : rest.projectOrder.indexOf(key))
  const listed = [...newest.keys()].sort((a, b) => placeOf(a) - placeOf(b) || (newest.get(b) ?? '').localeCompare(newest.get(a) ?? ''))
  return {
    agents,
    projects: listed.map((key) => ({ key, name: names.get(key) ?? key, checkouts: [...(checkouts.get(key)?.values() ?? [])] })),
    pinOrder: rest.pinOrder,
    source: 'anyhost',
  }
}

export function agentsOfSessions(sessions: readonly Session[], here: string): Agents {
  const names = new Map<string, string>()
  const agents = sessions.map((session): Agent => {
    const row = rowOf(session)
    const project = repoKeyOf(session.repository ?? '')
    if (!names.has(project)) names.set(project, project === noProject ? 'No project' : prettyName(repoNameOf(session.repository ?? '')))
    const state: AgentState = row.group === 'needs' ? 'blocked' : row.group === 'working' ? (session.process?.hasBackgroundWork === true ? 'tasks' : 'working') : row.group === 'replied' ? 'done' : 'idle'
    const machine = session.device?.name ?? ''
    return {
      id: session.id,
      title: session.title,
      project,
      checkout: session.cwd,
      branch: '',
      machine,
      isRemote: session.device !== undefined && session.device.id !== here,
      isOffline: false,
      state,
      since: session.process?.statusSince ?? row.at,
      shelf: session.parent === undefined ? 'active' : null,
      lastSaid: row.reason,
      at: row.at,
      snoozedUntil: '',
      pinnedAt: '',
      isUnread: row.isUnread,
      harness: session.harness,
      parent: session.parent ?? '',
      resting: 0,
    }
  })
  const newest = new Map<string, string>()
  for (const agent of agents) if (agent.at > (newest.get(agent.project) ?? '')) newest.set(agent.project, agent.at)
  return {
    agents,
    projects: [...newest.keys()].sort((a, b) => (newest.get(b) ?? '').localeCompare(newest.get(a) ?? '')).map((key) => ({ key, name: names.get(key) ?? key, checkouts: [] })),
    pinOrder: [],
    source: 'cmod',
  }
}

export type Counts = Readonly<Record<AgentState, number>>

export function countsOf(agents: readonly Agent[]): Counts {
  const counts: Record<AgentState, number> = { blocked: 0, done: 0, working: 0, tasks: 0, idle: 0 }
  for (const agent of agents) if (agent.shelf !== null && openShelves.has(agent.shelf) && !agent.isOffline) counts[agent.state] += 1
  return counts
}
