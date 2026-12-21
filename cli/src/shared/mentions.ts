import { keyOf } from './project.js'

export type Mentionable = { readonly id: string; readonly title: string; readonly lastAt: string; readonly agent?: string | undefined; readonly repository?: string | undefined; readonly parent?: string | undefined }

/** Gives each session the parent the agents listing knows, so an agent is named by its own session, not a fork's. */
export const withParents = <Each extends Mentionable>(sessions: readonly Each[], rows: readonly { readonly id: string; readonly parent: string }[]): Each[] => {
  const parents = new Map(rows.map((row) => [row.id, row.parent]))
  return sessions.map((session) => (session.parent !== undefined || !parents.has(session.id) ? session : { ...session, parent: parents.get(session.id) }))
}

const isRoot = (session: Mentionable) => session.parent === ''

/** The session that speaks for an agent: its own session over any fork, then the newest. */
const better = (a: Mentionable, b: Mentionable) => (isRoot(a) !== isRoot(b) ? isRoot(a) : a.lastAt > b.lastAt)

export type RefKind = 'agent' | 'thread' | 'channel' | 'project' | 'time'

export type Ref = { readonly kind: RefKind; readonly id: string; readonly label?: string | undefined }

export type FoundRef = { readonly kind: string; readonly id: string; readonly start: number; readonly end: number; readonly label?: string | undefined }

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
const thread = /(?<![\w#&/])#([0-9a-f]{8}(?:-[0-9a-z]+)+|th_[0-9a-z]+(?:-[0-9a-z]+)?)(?![\w-])/g

export const refHref = '#ref/'

const refKinds: readonly string[] = ['agent', 'thread', 'channel', 'project', 'time']

const isRefKind = (kind: string): kind is RefKind => refKinds.includes(kind)

const hrefPart = (part: string) => encodeURIComponent(part).replace(/[()]/g, (bracket) => `%${bracket.charCodeAt(0).toString(16).toUpperCase()}`)

const hrefOf = ({ kind, id, label }: Ref) => `${refHref}${kind}/${hrefPart(id)}${label === undefined ? '' : `/${hrefPart(label)}`}`

export const refOf = (href: string): Ref | undefined => {
  if (!href.startsWith(refHref)) return undefined
  const [kind, id, label] = href.slice(refHref.length).split('/')
  if (kind === undefined || id === undefined || !isRefKind(kind)) return undefined
  return { kind, id: decodeURIComponent(id), ...(label === undefined ? {} : { label: decodeURIComponent(label) }) }
}

export const outsideCode = (text: string, change: (part: string) => string) =>
  text
    .split(code)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('')

const eachRef = (part: string, draw: (ref: Ref, whole: string) => string, isNamedToo = true) =>
  (isNamedToo ? part.replace(named, (whole, kind: 'channel' | 'project', id: string) => draw({ kind, id }, whole)) : part)
    .replace(exact, (whole, id: string) => draw({ kind: 'agent', id }, whole))
    .replace(thread, (whole, id: string) => draw({ kind: 'thread', id }, whole))

const linked = (ref: Ref, whole: string) => `[${whole.replace(/[[\]]/g, '')}](${hrefOf(ref)})`

const isFallback = (found: FoundRef) => (found.kind === 'thread' && found.label === found.id) || (found.kind === 'agent' && found.label !== undefined && found.id.startsWith(found.label))

const codeRanges = (text: string) => [...text.matchAll(new RegExp(code, 'g'))].map((match) => [match.index, match.index + match[0].length] as const)

const isDrawn = (found: FoundRef) => isRefKind(found.kind) && found.label !== undefined && !isFallback(found)

export const referencesIn = (whole: string, references: readonly FoundRef[], shown: string): FoundRef[] => {
  const at = whole.indexOf(shown)
  if (at === -1) return []
  return references.filter((found) => found.start >= at && found.end <= at + shown.length).map((found) => ({ ...found, start: found.start - at, end: found.end - at }))
}

export const linkReferences = (text: string, references?: readonly FoundRef[]): string => {
  const isNamedToo = references === undefined
  const ranges = codeRanges(text)
  const drawn = (references ?? []).filter((found) => isDrawn(found) && /^(?:#|@\[)/.test(text.slice(found.start, found.end)) && !ranges.some(([start, end]) => found.start < end && found.end > start)).toSorted((a, b) => a.start - b.start)
  let linkedText = ''
  let at = 0
  for (const found of drawn) {
    if (found.start < at) continue
    linkedText += linkPlain(text.slice(at, found.start), isNamedToo) + linked({ kind: found.kind as RefKind, id: found.id, label: found.label }, found.label ?? found.id)
    at = found.end
  }
  return linkedText + linkPlain(text.slice(at), isNamedToo)
}

const linkPlain = (text: string, isNamedToo: boolean): string => outsideCode(text, (part) => eachRef(part, linked, isNamedToo))

const newest = <Each extends Mentionable>(sessions: readonly Each[]): Each | undefined => sessions.reduce<Each | undefined>((best, each) => (best === undefined || better(each, best) ? each : best), undefined)

export const sessionOf = <Each extends Mentionable>(id: string, sessions: readonly Each[]): Each | undefined =>
  newest(id.startsWith('ag_') ? sessions.filter((session) => session.agent === id) : sessions.filter((session) => session.id.slice(0, 8) === id.slice(0, 8)))

export const nameOf = (id: string, sessions: readonly Mentionable[]): string => sessionOf(id, sessions)?.title ?? id.slice(0, 8)

export const plainReferences = (text: string, sessions: readonly Mentionable[]): string =>
  eachRef(text, (ref, whole) => {
    if (ref.kind === 'agent') return whole.startsWith('@[') || sessionOf(ref.id, sessions) !== undefined ? `@${nameOf(ref.id, sessions)}` : whole
    if (ref.kind === 'channel') return `#${ref.id}`
    if (ref.kind === 'project') return ref.id.split('/').at(-1) ?? ref.id
    return whole
  })

const isNamable = (title: string) => title.trim() !== '' && !title.startsWith('@[') && !title.includes('\n')

export const mentionIdOf = (session: Mentionable) => session.agent ?? session.id

export const agentsOf = <Each extends Mentionable>(sessions: readonly Each[]): Each[] => {
  const byAgent = new Map<string, Each>()
  for (const session of sessions) {
    const known = byAgent.get(mentionIdOf(session))
    if (known === undefined || better(session, known)) byAgent.set(mentionIdOf(session), session)
  }
  const byTitle = new Map<string, Each>()
  for (const session of byAgent.values()) {
    const known = byTitle.get(session.title)
    if (known === undefined || better(session, known)) byTitle.set(session.title, session)
  }
  return [...byTitle.values()]
}

const escaped = (title: string) => title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const typedMentions = (sessions: readonly Mentionable[]) => {
  const named = agentsOf(sessions).filter((session) => isNamable(session.title))
  const byTitle = new Map(named.map((session) => [session.title, mentionIdOf(session)]))
  const titles = [...byTitle.keys()].sort((a, b) => b.length - a.length).map(escaped)
  return { byTitle, typed: titles.length === 0 ? undefined : new RegExp(`(?<![\\w@])@(${titles.join('|')})(?![\\w#-])`, 'g') }
}

export const encodeMentions = (text: string, sessions: readonly Mentionable[]): string => {
  const { byTitle, typed } = typedMentions(sessions)
  if (typed === undefined) return text
  return outsideCode(text, (part) => part.replace(typed, (_, title: string) => `@[person+${byTitle.get(title)}]`))
}

export type Part = { readonly text: string; readonly isTag: boolean }

export const composerParts = (text: string, sessions: readonly Mentionable[]): Part[] => {
  const { typed } = typedMentions(sessions)
  const tags: (readonly [number, number])[] = []
  let at = 0
  for (const [index, part] of text.split(code).entries()) {
    if (index % 2 === 0) for (const pattern of [typed, exact, handle, named, thread]) if (pattern !== undefined) for (const match of part.matchAll(pattern)) tags.push([at + match.index, at + match.index + match[0].length])
    at += part.length
  }
  const parts: Part[] = []
  let from = 0
  for (const [start, end] of tags.sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
    if (start < from) continue
    if (start > from) parts.push({ text: text.slice(from, start), isTag: false })
    parts.push({ text: text.slice(start, end), isTag: true })
    from = end
  }
  if (from < text.length) parts.push({ text: text.slice(from), isTag: false })
  return parts
}

export const typingMention = (before: string): string | undefined => {
  const typed = /(?:^|\s)@([^@\s]*)$/.exec(before)?.[1]
  return typed === undefined || typed.length > 40 ? undefined : typed
}

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const startsWords = (text: string, wanted: string) => {
  const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const from = (at: number, word: number, letter: number): boolean => {
    if (at === wanted.length) return true
    if (words[word]?.[letter] === wanted[at] && from(at + 1, word, letter + 1)) return true
    return words.some((each, next) => next > word && each[0] === wanted[at] && from(at + 1, next, 1))
  }
  return from(0, -1, 0)
}

const closeness = (text: string, wanted: string): number | undefined => {
  const squashed = squash(text)
  if (wanted === '') return 1
  if (squashed === wanted) return 0
  if (squashed.startsWith(wanted)) return 1
  if (squashed.includes(wanted)) return 2
  return startsWords(text, wanted) ? 3 : undefined
}

const ranked = <Each>(query: string, rows: readonly Each[], textOf: (row: Each) => string, newer: (a: Each, b: Each) => number, worst = 3) => {
  const wanted = squash(query)
  return rows
    .map((row) => ({ row, score: closeness(textOf(row), wanted) }))
    .filter((each): each is { row: Each; score: number } => each.score !== undefined && each.score <= worst)
    .sort((a, b) => a.score - b.score || newer(a.row, b.row))
    .map((each) => each.row)
}

export const choicesFor = (query: string, known: Known): Choice[] => {
  const wanted = query.trim()
  const agents = ranked(wanted, agentsOf(known.sessions), (session) => session.title, (a, b) => Number(isRoot(b)) - Number(isRoot(a)) || b.lastAt.localeCompare(a.lastAt))
    .slice(0, 5)
    .map((session): Choice => ({ kind: 'agent', id: mentionIdOf(session), label: session.title, detail: [session.project.split('/').at(-1), session.device?.name].filter(Boolean).join(' · '), insert: isNamable(session.title) ? `@${session.title} ` : `@[person+${mentionIdOf(session)}] ` }))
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
      : ranked(wanted, known.threads, (each) => each.title, (a, b) => b.at.localeCompare(a.at), 2)
          .slice(0, 5)
          .map((each): Choice => ({ kind: 'thread', id: each.id, label: each.title, detail: `#${each.channel}`, insert: `#${each.id} ` }))
  return [...agents, ...projects, ...channels, ...threads]
}

const sigils: Readonly<Record<string, string>> = { agent: '@', thread: '#', channel: '#', project: '' }

export const withLabels = (text: string, references: readonly FoundRef[] | undefined): string =>
  (references ?? [])
    .filter((found) => found.label !== undefined && !isFallback(found))
    .toSorted((a, b) => b.start - a.start)
    .reduce((shown, found) => shown.slice(0, found.start) + (sigils[found.kind] ?? '') + (found.label ?? '') + shown.slice(found.end), text)

export const chipTitle = (title: string): string => title.replace(/^(?:@(?:\[person\+[^\]\s]+\]|[\w.-]+)\s+)+/, '')

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (value: number) => String(value).padStart(2, '0')

export const timeChip = (instant: string, now: Date): string => {
  const at = new Date(instant)
  const clock = `${two(at.getHours())}:${two(at.getMinutes())}`
  if (at.toDateString() === now.toDateString()) return `today ${clock}`
  const year = at.getFullYear() === now.getFullYear() ? '' : ` ${at.getFullYear()}`
  return `${weekdays[at.getDay()]} ${at.getDate()} ${months[at.getMonth()]}${year} ${clock}`
}

export const fromNow = (instant: string, now: Date): string => {
  const minutes = Math.round((Date.parse(instant) - now.getTime()) / 60_000)
  const size = Math.abs(minutes)
  const span = size < 1 ? '' : size < 60 ? `${size} min` : size < 1440 ? `${Math.round(size / 60)} h` : `${Math.round(size / 1440)} d`
  if (span === '') return 'now'
  return minutes > 0 ? `in ${span}` : `${span} ago`
}
