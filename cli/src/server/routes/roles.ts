import { Hono } from 'hono'
import { z } from 'zod'
import { providerOn } from '../devices.js'
import { liveSessions } from '../live.js'

const viewSchema = z.looseObject({
  roles: z.array(z.looseObject({ name: z.string(), description: z.string(), color: z.string().optional(), order: z.number(), facts: z.array(z.string()) })),
  hooks: z.array(z.looseObject({ name: z.string(), events: z.array(z.string()), roles: z.array(z.string()) })),
  problems: z.array(z.looseObject({ source: z.string(), message: z.string() })),
  defaultRole: z.string(),
})

const currentSchema = z.looseObject({ role: z.string().nullable() })

type Call = (...args: readonly unknown[]) => Promise<unknown>

async function projectRoles(project: string, members: readonly { readonly id: string; readonly title: string }[]) {
  const provider = (await providerOn('roles/Roles', 'roles', members[0]?.id ?? '')) as Readonly<Record<string, Call>> | undefined
  if (provider === undefined) return { project, problem: 'The machine that runs these sessions runs no roles.', roles: [], sessions: [] }
  const [view, current] = await Promise.all([provider['roles']!(project).then((answer) => viewSchema.parse(answer)), Promise.all(members.map(async (member) => ({ ...member, role: currentSchema.parse(await provider['current']!(member.id)).role })))])
  return {
    project,
    problem: view.problems.map((each) => `${each.source}: ${each.message}`).join('\n') || null,
    roles: view.roles
      .toSorted((a, b) => a.order - b.order)
      .map((role) => ({ name: role.name, description: role.description, color: role.color ?? null, facts: role.facts, hooks: view.hooks.filter((hook) => hook.roles.length === 0 || hook.roles.includes(role.name)).map((hook) => ({ name: hook.name, events: hook.events })), isDefault: role.name === view.defaultRole })),
    sessions: current.map((each) => ({ ...each, role: each.role ?? view.defaultRole })),
  }
}

export const rolesRoute = new Hono().get('/', async (c) => {
  const byProject = new Map<string, { id: string; title: string }[]>()
  for (const session of await liveSessions()) {
    const project = session.project || session.cwd
    byProject.set(project, [...(byProject.get(project) ?? []), { id: session.id, title: session.title }])
  }
  const projects = await Promise.all([...byProject].map(([project, members]) => projectRoles(project, members).catch((error: unknown) => ({ project, problem: error instanceof Error ? error.message : String(error), roles: [], sessions: [] }))))
  return c.json(projects.toSorted((a, b) => a.project.localeCompare(b.project)))
})
