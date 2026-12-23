import { z } from 'zod'
import { noProject } from './agents.js'

export const projectSectionSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1), projects: z.array(z.string().min(1)) })

export type ProjectSection = z.infer<typeof projectSectionSchema>

export const projectSectionsSchema = z.object({ sections: z.array(projectSectionSchema) })

export const baseProjectSection = 'projects'

export type Drop = { readonly before: string } | { readonly section: string }

export type Move = { readonly projects: readonly string[]; readonly before: string | null }

export function projectSections(saved: readonly ProjectSection[], order: readonly string[]): ProjectSection[] {
  const placed = new Set(saved.flatMap((section) => section.projects))
  return [
    ...saved.map((section) => ({ ...section, projects: order.filter((key) => section.projects.includes(key)) })),
    { id: baseProjectSection, name: 'Projects', projects: order.filter((key) => !placed.has(key)) },
  ]
}

const sectionOf = (saved: readonly ProjectSection[], key: string) => saved.find((section) => section.projects.includes(key))?.id ?? baseProjectSection

const placed = (order: readonly string[], project: string, before: string | null): Move => {
  const rest = order.filter((key) => key !== project)
  const at = before === null ? rest.length : rest.indexOf(before)
  const next = [...rest.slice(0, at), project, ...rest.slice(at)]
  return { projects: next.filter((key) => key !== noProject), before: null }
}

/** The order once these projects moved, before that one or to the end. */
export function reordered(order: readonly string[], { projects, before }: Move): string[] {
  const rest = order.filter((key) => !projects.includes(key))
  const at = before === null ? -1 : rest.indexOf(before)
  return at === -1 ? [...rest, ...projects] : [...rest.slice(0, at), ...projects, ...rest.slice(at)]
}

export function dropped(saved: readonly ProjectSection[], order: readonly string[], project: string, on: Drop): { readonly sections: ProjectSection[]; readonly move: Move | null } {
  const to = 'before' in on ? sectionOf(saved, on.before) : on.section
  const sections = saved.map((section) => ({ ...section, projects: [...section.projects.filter((key) => key !== project), ...(section.id === to ? [project] : [])] }))
  if ('before' in on) return { sections, move: placed(order, project, on.before) }
  const rest = order.filter((key) => key !== project)
  const last = projectSections(sections, rest).find((section) => section.id === to)?.projects.at(-1)
  if (last === undefined) return { sections, move: null }
  return { sections, move: placed(order, project, rest[rest.indexOf(last) + 1] ?? null) }
}
