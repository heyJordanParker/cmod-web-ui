import { z } from 'zod'

const answerSchema = z.looseObject({ roles: z.array(z.looseObject({ name: z.string(), description: z.string(), color: z.string().nullish(), instructions: z.string() })) })

/** An agent, with the project it belongs to. One every project shares has none. */
type Named = { readonly name: string; readonly project: string | null }

/** A role, with its project and the agents that list it. */
export type Role = Named & { readonly description: string; readonly color: string | null; readonly instructions: string; readonly agents: readonly Named[] }

type Lister = Named & { readonly roles: readonly string[] }

const isSame = (a: Role, b: Role) => a.name === b.name && a.instructions === b.instructions

/** The role an agent means by a name: its project's own, and else the one every project shares. */
export const roleOf = <T extends Named>(roles: readonly T[], { project }: Pick<Named, 'project'>, name: string): T | undefined =>
  roles.find((role) => role.name === name && role.project === project) ?? roles.find((role) => role.name === name && role.project === null)

/** Every role once, with its agents. A project lists the shared roles too, so its own are those that differ from them, and its agents work in its own first. */
export function rolesIn(shared: unknown, projects: readonly { readonly project: string; readonly answer: unknown }[], agents: readonly Lister[]): Role[] {
  const listed = (answer: unknown, project: string | null): Role[] => answerSchema.parse(answer).roles.map(({ name, description, color, instructions }) => ({ name, description, color: color ?? null, instructions, project, agents: [] }))
  const everywhere = listed(shared, null)
  const roles = [...everywhere, ...projects.flatMap(({ project, answer }) => listed(answer, project).filter((role) => !everywhere.some((each) => isSame(each, role))))]
  return roles.map((role) => ({ ...role, agents: agents.filter((agent) => agent.roles.some((name) => roleOf(roles, agent, name) === role)).map(({ name, project }) => ({ name, project })).toSorted((a, b) => a.name.localeCompare(b.name)) }))
}

type Worker = { readonly agentType?: string | undefined; readonly repository?: string | undefined }

export const projectOf = (repository: string): string => repository.split('/').slice(-2).join('/')

/** The running sessions of an agent. */
export const sessionsOf = <T extends Worker>({ name, project }: Named, sessions: readonly T[]): T[] =>
  sessions.filter((session) => session.agentType === name && (project === null || projectOf(session.repository ?? '') === project))
