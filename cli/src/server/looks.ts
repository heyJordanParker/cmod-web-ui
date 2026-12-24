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

/** Every agent with a file on this machine, and the agent each author on the Board runs as. */
let kept: Promise<Looks> | undefined

export const looksNow = (): Promise<Looks> => (kept ??= readLooks())

export async function readLooks(): Promise<Looks> {
  const [providers, here, sessions] = await Promise.all([providersOf('cmod/Agents'), hereId(), call(workers, 'cmod/Sessions', 'sessions', [{ everyProject: true }])])
  const provider = providers.find((each) => each.device.id === here)
  if (provider === undefined) return { agents: [], authors: {} }
  const placed = sessions.map((each) => ({ ...each, folder: each.cwd || each.project })).filter((each) => each.repository !== undefined && each.repository !== '')
  const folders = new Map<string, string>()
  for (const { repository, project, cwd } of placed) for (const folder of [project, cwd]) if (folder !== '' && existsSync(`${folder}/.git`) && folder.endsWith(`/${repository!.split('/').at(-1)}`) && folder.length < (folders.get(repository!)?.length ?? Infinity)) folders.set(repository!, folder)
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
        at.set(key, agents.push({ key, name: each.name, description: each.description, project, path, color: each.color?.name ?? null, icon: each.settings.icon ?? null, picture: each.settings.picture ?? null }) - 1)
      }
    }),
  )
  const byName = new Map(agents.map((each, index) => [each.name, index]))
  const authors: Record<string, number> = {}
  for (const { id, agent, agentType, repository } of placed.toSorted((a, b) => a.lastAt.localeCompare(b.lastAt))) {
    if (agentType === undefined) continue
    const index = at.get(`${projectOf(repository!)}:${agentType}`) ?? at.get(`:${agentType}`) ?? byName.get(agentType)
    if (index === undefined) continue
    authors[id.slice(0, 8)] = index
    if (agent !== undefined) authors[agent] = index
  }
  return { agents, authors }
}
