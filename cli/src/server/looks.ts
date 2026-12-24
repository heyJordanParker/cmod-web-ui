import { existsSync } from 'node:fs'
import { z } from 'zod'
import type { AgentLook, Looks } from '../shared/looks.js'
import { call, hereId, providersOf } from './cmod.js'

const workers = z.array(z.looseObject({ id: z.string(), agent: z.string().optional(), agentType: z.string().optional(), project: z.string(), cwd: z.string(), repository: z.string().optional(), lastAt: z.string() }))

const listed = z.looseObject({
  agents: z.array(
    z.looseObject({
      name: z.string(),
      description: z.string(),
      color: z.looseObject({ name: z.string() }).nullable(),
      settings: z.looseObject({ icon: z.string().optional(), picture: z.string().optional() }),
      definedBy: z.looseObject({ file: z.looseObject({ path: z.string() }).optional() }),
    }),
  ),
})

const projectOf = (repository: string) => repository.split('/').slice(-2).join('/')

/** The look each agent without an icon starts with. The build writes these lines into the agents' files. */
const starting: Readonly<Record<string, readonly [color: string, icon: string]>> = {
  'anyhost-orchestrator': ['blue', 'link'],
  'claude-inbox-orchestrator': ['cyan', 'flag'],
  'cmod-claude-code-orchestrator': ['cyan', 'sparkle'],
  'cmod-herdr-ui-orchestrator': ['cyan', 'eye'],
  'cmod-orchestrator': ['blue', 'terminal'],
  'cmod-web-ui-orchestrator': ['purple', 'star'],
  'constructor-orchestrator': ['cyan', 'gear'],
  'copium-orchestrator': ['green', 'rocket'],
  'dent-orchestrator': ['blue', 'dollar'],
  'dotfiles-orchestrator': ['yellow', 'folder'],
  'oneclaude-orchestrator': ['yellow', 'user'],
  'php-sharp-builder': ['purple', 'wrench'],
  'php-sharp-orchestrator': ['purple', 'bolt'],
  'rulebook-orchestrator': ['green', 'shield'],
  'totalrecall-orchestrator': ['green', 'history'],
  prober: ['blue', 'question'],
}

/** The project's main checkout, whichever of its worktrees the folder is in. */
async function mainCheckoutOf(folder: string): Promise<string | undefined> {
  if (folder === '' || !existsSync(folder)) return undefined
  const run = Bun.spawn(['git', '-C', folder, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { stdout: 'pipe', stderr: 'ignore' })
  const shared = (await new Response(run.stdout).text()).trim()
  return shared.endsWith('/.git') ? shared.slice(0, -5) : undefined
}

let kept: Promise<Looks> | undefined

export const looksNow = (): Promise<Looks> =>
  (kept ??= readLooks().catch((error: unknown) => {
    kept = undefined
    throw error
  }))

/** Every agent with a file on this computer, read from its project's main checkout, and the agent each author runs as, on any computer. */
export async function readLooks(): Promise<Looks> {
  const [providers, everySessions, here] = await Promise.all([providersOf('cmod/Agents'), providersOf('cmod/Sessions'), hereId()])
  const provider = providers.find((each) => each.device.id === here)
  if (provider === undefined) throw new Error('No program on this computer provides cmod/Agents yet.')
  const everySession = { everyProject: true }
  const answers = await Promise.all([
    call(workers, 'cmod/Sessions', 'sessions', [everySession]).then((sessions) => sessions.map((each) => ({ ...each, isHere: true }))),
    ...everySessions
      .filter((each) => each.mod === 'cmod' && each.device.id !== here)
      .map(async (each) => {
        try {
          return workers.parse(await (each['sessions'] as (scope: typeof everySession) => Promise<unknown>)(everySession)).map((session) => ({ ...session, isHere: false }))
        } catch (error) {
          console.error(`cmod-web-ui could not read the sessions of ${each.device.name}: ${error instanceof Error ? error.message : String(error)}`)
          return []
        }
      }),
  ])
  const placed = answers.flat().map((each) => ({ ...each, repository: each.repository ?? '' }))
  const places = new Set(placed.filter((each) => each.isHere).flatMap((each) => [each.cwd, each.project]))
  const checkouts = new Map(await Promise.all([...places].map(async (folder) => [folder, await mainCheckoutOf(folder)] as const)))
  const folders = new Map<string, string>()
  for (const { repository, project, cwd, isHere } of placed)
    for (const folder of isHere ? [checkouts.get(cwd), checkouts.get(project)] : []) if (folder !== undefined && repository !== '' && folder.toLowerCase().endsWith(`/${repository.split('/').at(-1)}`)) folders.set(repository, folder)
  const agents: AgentLook[] = []
  const at = new Map<string, number>()
  await Promise.all(
    [...folders].map(async ([repository, folder]) => {
      const answer = listed.parse(await (provider['list'] as (folder: string) => Promise<unknown>)(folder))
      for (const each of answer.agents) {
        const path = each.definedBy.file?.path
        if (path === undefined || path.includes('/plugins/')) continue
        const project = path.startsWith(`${folder}/`) ? projectOf(repository) : null
        const key = `${project ?? ''}:${each.name}`
        if (at.has(key)) continue
        const first = each.settings.icon === undefined ? starting[each.name] : undefined
        at.set(key, agents.push({ key, name: each.name, description: each.description, project, path, color: first?.[0] ?? each.color?.name ?? null, icon: first?.[1] ?? each.settings.icon ?? null, picture: each.settings.picture ?? null }) - 1)
      }
    }),
  )
  const authors: Record<string, number> = {}
  for (const { id, agent, agentType, repository } of placed.toSorted((a, b) => a.lastAt.localeCompare(b.lastAt))) {
    if (agentType === undefined) continue
    const index = at.get(`${projectOf(repository)}:${agentType}`) ?? at.get(`:${agentType}`)
    if (index === undefined) continue
    authors[id.slice(0, 8)] = index
    if (agent !== undefined) authors[agent] = index
  }
  return { agents, authors }
}
