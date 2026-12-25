import { agentIn } from './direct.js'
import { byPicks, type Picks } from './picks.js'
import { z } from 'zod'
import { ownerOf } from './board.js'
import { keyOf } from './project.js'
import { ranked, searched, type Choice } from './known.js'
import { partsOf, sessionOf, type Mentionable, type Named } from './mentions.js'

/** Every machine's Skills: those every project of a machine has, those of one project, and where each agent works. */
export const skillsSchema = z.object({
  here: z.string(),
  descriptions: z.record(z.string(), z.string()),
  personOnly: z.array(z.string()),
  machines: z.record(z.string(), z.array(z.string())),
  projects: z.array(z.object({ machine: z.string(), folder: z.string(), repository: z.string(), own: z.array(z.string()) })),
  agents: z.record(z.string(), z.number()),
})

export type Skills = z.infer<typeof skillsSchema>

/** Where someone reads a text: the machine, and the folder they work in. */
export type Reader = { readonly machine: string; readonly folder: string; readonly name?: string | undefined }

type Worker = Mentionable & { readonly project: string; readonly cwd?: string | undefined; readonly device?: { readonly id: string } | undefined }

/** Whom a text goes to: one session, a session about to start in a place, or on the Board the agents it tags, then the agent, then the channel. */
export type Audience = { readonly session?: string | undefined; readonly place?: { readonly machine: string; readonly folder: string } | undefined; readonly agent?: string | undefined; readonly channel?: string | undefined }

/** Whom a post in a thread goes to when it tags no agent: the other member of a direct message, the assignee, or with none the channel's project. */
export const audienceOf = (thread: Parameters<typeof ownerOf>[0] & { readonly channel: string }): Audience => {
  const owner = agentIn(thread.channel) ?? ownerOf(thread)
  return { channel: thread.channel, agent: owner === 'person' ? undefined : owner }
}

const readerOf = (id: string, skills: Skills, sessions: readonly Worker[]): Reader => {
  const session = sessionOf(id, sessions)
  if (session !== undefined) return { machine: session.device?.id ?? skills.here, folder: session.project || (session.cwd ?? ''), name: session.title }
  const project = skills.projects[skills.agents[id] ?? skills.agents[id.slice(0, 8)] ?? -1]
  return { machine: project?.machine ?? skills.here, folder: project?.folder ?? '' }
}

const readerOfChannel = (channel: string, skills: Skills): Reader => {
  const checkouts = skills.projects.filter((each) => each.machine === skills.here && keyOf(each.repository)?.split('/').at(-1) === channel)
  return { machine: skills.here, folder: checkouts.toSorted((a, b) => a.folder.length - b.folder.length)[0]?.folder ?? '' }
}

export const readersOf = (text: string, audience: Audience, skills: Skills, sessions: readonly Worker[], names: readonly Named[]): Reader[] => {
  if (audience.session !== undefined) return [readerOf(audience.session, skills, sessions)]
  if (audience.place !== undefined) return [{ ...audience.place, machine: audience.place.machine || skills.here }]
  const tagged = [...new Set(partsOf(text, names).flatMap((part) => (part.tag?.kind === 'agent' ? [part.tag.id] : [])))]
  if (tagged.length > 0) return tagged.map((id) => readerOf(id, skills, sessions))
  if (audience.agent !== undefined) return [readerOf(audience.agent, skills, sessions)]
  return [readerOfChannel(audience.channel ?? '', skills)]
}

const namesAt = (reader: Reader, skills: Skills): readonly string[] => [...(skills.machines[reader.machine] ?? []), ...(skills.projects.find((each) => each.machine === reader.machine && each.folder === reader.folder)?.own ?? [])]

/** The Skills at least one reader can run, each with the readers that have it. A session runs what a person sends it. An agent reads a Board post, so a Skill only a person can call does nothing there. */
export const skillsFor = (readers: readonly Reader[], { session, place }: Audience, skills: Skills): ReadonlyMap<string, readonly Reader[]> => {
  const left = new Set(session === undefined && place === undefined ? skills.personOnly : [])
  const found = new Map<string, Reader[]>()
  for (const reader of readers) for (const name of new Set(namesAt(reader, skills))) if (!left.has(name)) found.set(name, [...(found.get(name) ?? []), reader])
  return found
}

export const skillChoices = (query: string, known: ReadonlyMap<string, readonly Reader[]>, readers: readonly Reader[], skills: Skills, picks: Picks = {}): Choice[] =>
  ranked(query, searched([...known.keys()], (name) => name), byPicks(picks, (name) => `skill:${name}`, (a, b) => a.localeCompare(b))).map((name) => {
    const having = known.get(name) ?? []
    const only = having.length < readers.length ? having.map((reader) => reader.name).filter(Boolean).join(', ') : ''
    return { group: 'Skills', kind: 'skill', id: name, label: `/${name}`, detail: `${only === '' ? '' : `Only ${only}. `}${skills.descriptions[name] ?? ''}`, written: `/${name}` }
  })
