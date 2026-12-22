import { existsSync } from 'node:fs'
import type { Subscription } from '@cmodjs/core/utils/subscription.js'
import { z } from 'zod'
import type { Skills } from '../shared/skills.js'
import { inMenuOrder, isOwnOf, type StartAgent } from '../shared/start-as.js'
import { call, hereId, providersOf, type Provider } from './cmod.js'

/** The Skills of a folder a person can call. One only an agent can call is refused when a person's text opens with it. */
export const listedSchema = z
  .looseObject({ skills: z.array(z.looseObject({ name: z.string(), description: z.string(), project: z.looseObject({ path: z.string() }).nullable(), isUserInvocable: z.boolean().optional(), isAgentInvocable: z.boolean().optional() })) })
  .transform(({ skills }) => ({ skills: skills.filter((each) => each.isUserInvocable !== false) }))

const workersSchema = z.array(z.looseObject({ id: z.string(), agent: z.string().optional(), project: z.string(), cwd: z.string(), repository: z.string().optional(), lastAt: z.string() }))

type MachineSkills = { readonly shared: readonly string[]; readonly projects: Skills['projects']; readonly descriptions: Skills['descriptions']; readonly personOnly: readonly string[]; readonly agents: readonly (readonly [string, string])[] }

const everySession = { everyProject: true }

const kept = new Map<string, MachineSkills>()

async function readMachine(machine: string, isKept: (folder: string) => boolean, agents: Provider, sessions: Provider | undefined): Promise<MachineSkills> {
  const listed = sessions === undefined ? await call(workersSchema, 'cmod/Sessions', 'sessions', [everySession]) : workersSchema.parse(await (sessions['sessions'] as (scope: typeof everySession) => Promise<unknown>)(everySession))
  const workers = listed.toSorted((a, b) => a.lastAt.localeCompare(b.lastAt)).map((each) => ({ ...each, folder: each.project || each.cwd }))
  const repositories = new Map(workers.flatMap((each) => (each.repository === undefined || each.repository === '' || !isKept(each.folder) ? [] : [[each.folder, each.repository] as const])))
  const list = agents['list'] as (folder: string) => Promise<unknown>
  const answers = await Promise.all([...repositories.keys()].map(async (folder) => ({ folder, skills: listedSchema.parse(await list(folder)).skills })))
  return {
    shared: [...new Set(answers.flatMap(({ skills }) => skills.filter((each) => each.project === null).map((each) => each.name)))],
    projects: answers.map(({ folder, skills }) => ({ machine, folder, repository: repositories.get(folder) ?? '', own: skills.filter((each) => each.project !== null).map((each) => each.name) })),
    descriptions: Object.fromEntries(answers.flatMap(({ skills }) => skills.map((each) => [each.name, each.description]))),
    personOnly: [...new Set(answers.flatMap(({ skills }) => skills.filter((each) => each.isAgentInvocable === false).map((each) => each.name)))],
    agents: workers.flatMap((each) => [[each.id.slice(0, 8), each.folder] as const, ...(each.agent === undefined ? [] : [[each.agent, each.folder] as const])]),
  }
}

/** Every machine's Skills. A machine that does not answer keeps its last ones. */
export async function readSkills(): Promise<Skills> {
  const [agents, sessions, here] = await Promise.all([providersOf('cmod/Agents'), providersOf('cmod/Sessions'), hereId()])
  await Promise.all(
    agents.map(async (provider) => {
      const { id, name } = provider.device
      const held = id === here ? undefined : sessions.find((each) => each.mod === 'cmod' && each.device.id === id)
      if (id !== here && held === undefined) return
      await readMachine(id, id === here ? existsSync : () => true, provider, held).then(
        (read) => kept.set(id, read),
        (error: unknown) => console.error(`cmod-web-ui could not read the Skills of ${name}, so it shows the last it read: ${error instanceof Error ? error.message : String(error)}`),
      )
    }),
  )
  const projects = [...kept].flatMap(([machine, each]) => each.projects.filter((project) => machine !== here || project.own.length > 0))
  const placeOf = new Map(projects.map((project, index) => [`${project.machine}\n${project.folder}`, index]))
  return {
    here,
    descriptions: Object.assign({}, ...[...kept].toSorted(([a], [b]) => Number(a === here) - Number(b === here)).map(([, each]) => each.descriptions)) as Skills['descriptions'],
    personOnly: [...new Set([...kept.values()].flatMap((each) => each.personOnly))],
    machines: Object.fromEntries([...kept].map(([machine, each]) => [machine, [...each.shared]])),
    projects,
    agents: Object.fromEntries([...kept].flatMap(([machine, each]) => each.agents.flatMap(([id, folder]) => {
      const place = placeOf.get(`${machine}\n${folder}`)
      return place === undefined ? [] : [[id, place]]
    }))),
  }
}

let current: Promise<Skills> | undefined

export const skillsNow = (): Promise<Skills> =>
  (current ??= readSkills().catch((error: unknown) => {
    current = undefined
    throw error
  }))

let onChanged: () => void = () => undefined

const forget = () => {
  current = undefined
  onChanged()
}

const seen = new Set<string>()

/** Reads the Skills again once a session starts in a folder no read has seen. */
export function noticeFolders(folders: readonly string[]): void {
  const unseen = folders.filter((folder) => !seen.has(folder))
  if (unseen.length === 0) return
  const isFirst = seen.size === 0
  for (const folder of unseen) seen.add(folder)
  if (!isFirst) forget()
}

const followed: Subscription[] = []

/** Reads the Skills again once a machine's change. */
export async function followSkills(changed: () => void): Promise<void> {
  const providers = await providersOf('cmod/Agents')
  for (const subscription of followed.splice(0)) subscription.remove()
  onChanged = changed
  for (const provider of providers) followed.push((provider['onChange'] as (listener: () => void) => Subscription)(forget))
  forget()
}

const agentsSchema = z.looseObject({ agents: z.array(z.looseObject({ name: z.string(), description: z.string(), project: z.looseObject({ path: z.string() }).nullable(), definedBy: z.looseObject({ file: z.looseObject({ path: z.string() }).optional(), folder: z.looseObject({ path: z.string() }).optional() }), isDefault: z.boolean().default(false) })) })

/** The agents a session in a folder can run as, the project's own first. On another machine, the folder is its checkout of the same repository. */
export async function agentsAt(machine: string, folder: string): Promise<StartAgent[]> {
  const [providers, { here, projects }] = await Promise.all([providersOf('cmod/Agents'), skillsNow()])
  const at = machine === '' ? here : machine
  const provider = providers.find((each) => each.device.id === at)
  if (provider === undefined) return []
  const repository = projects.find((each) => each.machine === here && each.folder === folder)?.repository
  const there = at === here || repository === undefined || repository === '' ? folder : (projects.find((each) => each.machine === at && each.repository === repository)?.folder ?? folder)
  const { agents } = agentsSchema.parse(await (provider['list'] as (folder: string) => Promise<unknown>)(there))
  return inMenuOrder(agents.map((agent) => ({ name: agent.name, description: agent.description, isOwn: isOwnOf(there, agent), isDefault: agent.isDefault })))
}
