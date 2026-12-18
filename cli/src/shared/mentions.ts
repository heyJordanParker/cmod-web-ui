import { keyOf } from './project.js'

export type Mentionable = { readonly id: string; readonly title: string; readonly lastAt: string; readonly repository?: string | undefined }

export type RefKind = 'agent' | 'thread' | 'channel' | 'project'

export type Ref = { readonly kind: RefKind; readonly id: string }

export type Choice = Ref & { readonly label: string; readonly detail: string; readonly insert: string }

export type Known = {
  readonly sessions: readonly (Mentionable & { readonly project: string; readonly device?: { readonly name: string } | undefined })[]
  readonly channels: readonly string[]
  readonly threads: readonly { readonly id: string; readonly channel: string; readonly title: string; readonly at: string }[]
}

const code = /(```[\s\S]*?```|`[^`\n]*`)/
const exact = /@\[person\+([^\]\s]+)\]/g
const handle = /(?<![\w@.-])@([0-9a-f]{8})(?![\w-])/g
const named = /(?<![\w#&/])#(channel|project):([\w-]+(?:[./][\w-]+)*)/g
const thread = /(?<![\w#&/])#([0-9a-f]{8}(?:-[0-9a-z]+)+)/g

export const refHref = '#ref/'

const hrefOf = ({ kind, id }: Ref) => `${refHref}${kind}/${encodeURIComponent(id)}`

export const refOf = (href: string): Ref | undefined => {
  if (!href.startsWith(refHref)) return undefined
  const [kind, id] = href.slice(refHref.length).split('/')
  if (kind === undefined || id === undefined || !['agent', 'thread', 'channel', 'project'].includes(kind)) return undefined
  return { kind: kind as RefKind, id: decodeURIComponent(id) }
}

const outsideCode = (text: string, change: (part: string) => string) =>
  text
    .split(code)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('')

const eachRef = (part: string, draw: (ref: Ref, whole: string) => string) =>
  part
    .replace(exact, (whole, id: string) => draw({ kind: 'agent', id }, whole))
    .replace(handle, (whole, id: string) => draw({ kind: 'agent', id }, whole))
    .replace(named, (whole, kind: 'channel' | 'project', id: string) => draw({ kind, id }, whole))
    .replace(thread, (whole, id: string) => draw({ kind: 'thread', id }, whole))

export const linkReferences = (text: string): string => outsideCode(text, (part) => eachRef(part, (ref, whole) => `[${whole.replace(/[[\]]/g, '')}](${hrefOf(ref)})`))

export const sessionOf = <Each extends Mentionable>(id: string, sessions: readonly Each[]): Each | undefined => {
  const matching = sessions.filter((session) => session.id.slice(0, 8) === id.slice(0, 8))
  return matching.sort((a, b) => b.lastAt.localeCompare(a.lastAt))[0]
}

export const nameOf = (id: string, sessions: readonly Mentionable[]): string => sessionOf(id, sessions)?.title ?? id.slice(0, 8)

export const plainReferences = (text: string, sessions: readonly Mentionable[]): string =>
  eachRef(text, (ref, whole) => {
    if (ref.kind === 'agent') return whole.startsWith('@[') || sessionOf(ref.id, sessions) !== undefined ? `@${nameOf(ref.id, sessions)}` : whole
    if (ref.kind === 'channel') return `#${ref.id}`
    if (ref.kind === 'project') return ref.id.split('/').at(-1) ?? ref.id
    return whole
  })

export const isTypeable = (title: string) => /^\S+$/.test(title) && !title.startsWith('@[')

export const newestByTitle = <Each extends Mentionable>(sessions: readonly Each[]): Each[] => {
  const newest = new Map<string, Each>()
  for (const session of sessions) {
    const known = newest.get(session.title)
    if (known === undefined || session.lastAt > known.lastAt) newest.set(session.title, session)
  }
  return [...newest.values()]
}

const escaped = (title: string) => title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const encodeMentions = (text: string, sessions: readonly Mentionable[]): string => {
  const titled = newestByTitle(sessions).filter((session) => isTypeable(session.title))
  if (titled.length === 0) return text
  const byTitle = new Map(titled.map((session) => [session.title, session.id]))
  const titles = [...byTitle.keys()].sort((a, b) => b.length - a.length).map(escaped)
  const typed = new RegExp(`(?<![\\w@])@(${titles.join('|')})(?![\\w#-])`, 'g')
  return outsideCode(text, (part) => part.replace(typed, (_, title: string) => `@[person+${byTitle.get(title)}]`))
}

export const typingMention = (before: string): string | undefined => /(?:^|\s)@([^\s@]*)$/.exec(before)?.[1]

const closeness = (text: string, wanted: string) => (text.toLowerCase() === wanted ? 0 : text.toLowerCase().startsWith(wanted) ? 1 : 2)

const ranked = <Each>(wanted: string, rows: readonly Each[], textOf: (row: Each) => string, newer: (a: Each, b: Each) => number) =>
  rows
    .filter((row) => textOf(row).toLowerCase().includes(wanted))
    .sort((a, b) => closeness(textOf(a), wanted) - closeness(textOf(b), wanted) || newer(a, b))

export const choicesFor = (query: string, known: Known): Choice[] => {
  const wanted = query.toLowerCase()
  const agents = ranked(wanted, newestByTitle(known.sessions), (session) => session.title, (a, b) => b.lastAt.localeCompare(a.lastAt))
    .slice(0, 5)
    .map((session): Choice => ({ kind: 'agent', id: session.id, label: session.title, detail: [session.project.split('/').at(-1), session.device?.name].filter(Boolean).join(' · '), insert: isTypeable(session.title) ? `@${session.title} ` : `@[person+${session.id}] ` }))
  const projectKeys = [...new Set(known.sessions.flatMap((session) => keyOf(session.repository) ?? []))].sort()
  const projects = ranked(wanted, projectKeys, (key) => key.split('/').at(-1) ?? key, () => 0)
    .slice(0, 4)
    .map((key): Choice => ({ kind: 'project', id: key, label: key.split('/').at(-1) ?? key, detail: key.split('/')[0] ?? '', insert: `#project:${key} ` }))
  const channels = ranked(wanted, [...known.channels].sort(), (path) => path, () => 0)
    .slice(0, 4)
    .map((path): Choice => ({ kind: 'channel', id: path, label: `#${path}`, detail: 'channel', insert: `#channel:${path} ` }))
  const threads =
    wanted === ''
      ? []
      : ranked(wanted, known.threads, (each) => each.title, (a, b) => b.at.localeCompare(a.at))
          .slice(0, 5)
          .map((each): Choice => ({ kind: 'thread', id: each.id, label: each.title, detail: `#${each.channel}`, insert: `#${each.id} ` }))
  return [...agents, ...projects, ...channels, ...threads]
}
