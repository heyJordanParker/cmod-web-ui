import { channelLabel } from './direct.js'
import { timeLabel } from '@cmodjs/core/references.js'
import { near } from './near.js'
import { byPicks, type Picks } from './picks.js'
import { keyOf } from './project.js'
import { outsideQuotes } from './quotes.js'
import { projectNameOf } from './rows.js'

export type Mentionable = { readonly id: string; readonly title: string; readonly lastAt: string; readonly agent?: string | undefined; readonly repository?: string | undefined; readonly parent?: string | undefined; readonly agentType?: string | undefined }

/** Gives each session the parent the agents listing knows, so an agent is named by its own session, not a fork's. */
export const withParents = <Each extends Mentionable>(sessions: readonly Each[], rows: readonly { readonly id: string; readonly parent: string }[]): Each[] => {
  const parents = new Map(rows.map((row) => [row.id, row.parent]))
  return sessions.map((session) => (session.parent !== undefined || !parents.has(session.id) ? session : { ...session, parent: parents.get(session.id) }))
}

const isRoot = (session: Mentionable) => session.parent === ''

/** An agent that hands out a project's work, which a person writes to before its builders. */
const orchestrates = (session: Mentionable) => session.agentType?.endsWith('-orchestrator') === true

/** The session that speaks for an agent: its own session over any fork, then the newest. */
const better = (a: Mentionable, b: Mentionable) => (isRoot(a) !== isRoot(b) ? isRoot(a) : a.lastAt > b.lastAt)

export type RefKind = 'agent' | 'person' | 'thread' | 'channel' | 'project' | 'time'

export type Ref = { readonly kind: RefKind; readonly id: string; readonly label?: string | undefined }

export type FoundRef = { readonly kind: string; readonly id: string; readonly start: number; readonly end: number; readonly label?: string | undefined }

export type Choice = Tag & { readonly label: string; readonly detail: string; readonly written: string; readonly group: string; readonly isWorking?: boolean }

/** A name the Board knows, and the one agent or person it means. */
export type Named = { readonly id: string; readonly name: string }

export type Known = {
  readonly names: readonly Named[]
  readonly sessions: readonly (Mentionable & { readonly cwd: string; readonly device?: { readonly name: string } | undefined; readonly process?: { readonly status?: string | undefined } | undefined })[]
  readonly channels: readonly string[]
  readonly threads: readonly { readonly id: string; readonly channel: string; readonly title: string; readonly at: string; readonly stage?: string | undefined }[]
}

const code = /(```[\s\S]*?```|`[^`\n]*`)/
const exact = /@\[person\+([^\]\s]+)\]/g
const person = /@\[person\]/g
const handle = /(?<![\w@.-])@([0-9a-f]{8})(?![\w-])/g
const named = /(?<![\w#&/@])[#@](channel|project):([\w-]+(?:[./][\w-]+)*)/g
const thread = /(?<![\w#&/@])[#@]([0-9a-f]{8}(?:-[0-9a-z]+)+|th_[0-9a-z]+(?:-[0-9a-z]+)?)(?![\w-])/g

export const refHref = '#ref/'

const refKinds: readonly string[] = ['agent', 'person', 'thread', 'channel', 'project', 'time']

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

const linked = (ref: Ref, whole: string) => `[${whole.replace(/[[\]`<\\]/g, '')}](${hrefOf(ref)})`

export const refsIn = (text: string): Ref[] => {
  const found: Ref[] = []
  outsideCode(text, (part) => eachRef(part, (ref, whole) => (found.push(ref), whole)))
  return found
}

const isFallback = (found: FoundRef) => (found.kind === 'thread' && found.label === found.id) || (found.kind === 'agent' && found.label !== undefined && found.id.startsWith(found.label))

const codeRanges = (text: string) => [...text.matchAll(new RegExp(code, 'g'))].map((match) => [match.index, match.index + match[0].length] as const)

const isDrawn = (found: FoundRef) => isRefKind(found.kind) && found.label !== undefined && !isFallback(found)

/** Where the references of a text stand in the part of it that is shown. A part with lines taken out of it holds each one where it is written. */
export const referencesIn = (whole: string, references: readonly FoundRef[], shown: string): FoundRef[] => {
  const at = whole.indexOf(shown)
  if (at === -1) {
    const written = new Map(references.map((found) => [whole.slice(found.start, found.end), found]))
    return [...written].flatMap(([form, found]) => (form === '' ? [] : [...shown.matchAll(new RegExp(`${form.replace(/[\\[\]()+.*?^$|{}]/g, '\\$&')}(?:(?<=\\])|(?![\\w-]))`, 'g'))].map(({ index }) => ({ ...found, start: index, end: index + form.length }))))
  }
  return references.filter((found) => found.start >= at && found.end <= at + shown.length).map((found) => ({ ...found, start: found.start - at, end: found.end - at }))
}

export const linkReferences = (text: string, references?: readonly FoundRef[]): string => {
  const isNamedToo = references === undefined
  const ranges = codeRanges(text)
  const drawn = (references ?? []).filter((found) => isDrawn(found) && /^[#@]/.test(text.slice(found.start, found.end)) && !ranges.some(([start, end]) => found.start < end && found.end > start)).toSorted((a, b) => a.start - b.start)
  let linkedText = ''
  let at = 0
  for (const found of drawn) {
    if (found.start < at) continue
    linkedText += linkPlain(text.slice(at, found.start), isNamedToo) + linked({ kind: found.kind as RefKind, id: found.id, label: found.label }, found.label ?? found.id)
    at = found.end
  }
  return linkedText + linkPlain(text.slice(at), isNamedToo)
}

const link = /(!?\[[^\]]*\]\([^)]*\)|<[^>]*>)/

/** Changes a text outside its code, its links, and its tags. */
export const outsideLinks = (text: string, change: (part: string) => string): string =>
  outsideCode(text, (part) => part.split(link).map((each, index) => (index % 2 === 1 ? each : change(each))).join(''))

export const skillHref = '#skill/'

/** Links each `/name` that is a known Skill, outside code, links, and tags. */
export const linkSkills = (text: string, skills: ReadonlyMap<string, unknown>): string =>
  skills.size === 0 ? text : outsideLinks(text, (part) => part.replace(slashed, (whole, name: string) => (skills.has(name) ? `[${whole}](${skillHref}${name})` : whole)))

const linkPlain = (text: string, isNamedToo: boolean): string => outsideCode(text, (part) => eachRef(part, linked, isNamedToo))

const newest = <Each extends Mentionable>(sessions: readonly Each[]): Each | undefined => sessions.reduce<Each | undefined>((best, each) => (best === undefined || better(each, best) ? each : best), undefined)

export const sessionOf = <Each extends Mentionable>(id: string, sessions: readonly Each[]): Each | undefined =>
  newest(id.startsWith('ag_') ? sessions.filter((session) => session.agent === id) : sessions.filter((session) => session.id.slice(0, 8) === id.slice(0, 8)))

export const nameOf = (id: string, sessions: readonly Mentionable[]): string => sessionOf(id, sessions)?.title ?? id.slice(0, 8)

export const mentionIdOf = (session: Mentionable) => session.agent ?? session.id

const mentionOf = (id: string) => (id === 'person' ? '@[person]' : `@[person+${id}]`)

/** A longer name is the first prompt of a session nobody named, which nobody types whole. */
const longestTyped = 200

type Lookup = { readonly idOf: ReadonlyMap<string, string>; readonly longest: number }

const lookups = new WeakMap<readonly Named[], Lookup>()

/** The names by their lowercase form, built once for each read of the directory. */
const lookupOf = (names: readonly Named[]): Lookup => {
  const known = lookups.get(names)
  if (known !== undefined) return known
  const lookup = { idOf: new Map(names.map(({ id, name }) => [name.toLowerCase(), id])), longest: Math.min(longestTyped, Math.max(0, ...names.map(({ name }) => name.length))) }
  lookups.set(names, lookup)
  return lookup
}

const atSign = /(?<![\w@.-])@(?=[^\s@[])/g

/** What can stand right after a name: a letter, a path, or a file's ending makes it another word. */
const goesOn = /^(?:[\w#/-]|\.\w)/

type TypedName = { readonly start: number; readonly end: number; readonly id: string }

/** Each `@name` of a text that the directory knows, as the longest name it can be. */
function typedNames(text: string, names: readonly Named[]): TypedName[] {
  const { idOf, longest } = lookupOf(names)
  const found: TypedName[] = []
  for (const { index } of text.matchAll(atSign)) {
    if (index < (found.at(-1)?.end ?? 0)) continue
    const line = /^.*/.exec(text.slice(index + 1, index + 1 + longest))![0].toLowerCase()
    for (let size = line.length; size > 0; size--) {
      const id = idOf.get(line.slice(0, size))
      const end = index + 1 + size
      if (id === undefined || goesOn.test(text.slice(end, end + 2))) continue
      found.push({ start: index, end, id })
      break
    }
  }
  return found
}

export const encodeMentions = (text: string, names: readonly Named[]): string =>
  outsideCode(text, (code) =>
    outsideQuotes(code, (part) => {
      let encoded = ''
      let from = 0
      for (const { start, end, id } of typedNames(part, names)) {
        encoded += part.slice(from, start) + mentionOf(id)
        from = end
      }
      return encoded + part.slice(from)
    }),
  )

export type TagKind = RefKind | 'skill' | 'label'

export type Tag = { readonly kind: TagKind; readonly id: string }

export type Part = { readonly text: string; readonly tag?: Tag }

const slashed = /(?<=^|[\s("])\/([\w-]+(?::[\w-]+)*)(?![\w/:-]|\.\w)/g

/** A # and a word, which labels its post when the word is a defined one. */
export const hashtag = /(?<![\w#/&[])#([a-z][a-z0-9-]*)(?![\w:/-])/gi

const none: ReadonlyMap<string, unknown> = new Map()

export const partsOf = (text: string, names: readonly Named[], skills = none, labels = none): Part[] => {
  const finders: readonly (readonly [RegExp, (match: RegExpExecArray) => Tag | undefined])[] = [
    [person, () => ({ kind: 'person', id: 'person' })],
    [exact, ([, id]) => ({ kind: 'agent', id: id ?? '' })],
    [handle, ([, id]) => ({ kind: 'agent', id: id ?? '' })],
    [named, ([, kind, id]) => ({ kind: kind === 'channel' ? 'channel' : 'project', id: id ?? '' })],
    [thread, ([, id]) => ({ kind: 'thread', id: id ?? '' })],
    [slashed, ([, name]) => (skills.has(name ?? '') ? { kind: 'skill', id: name ?? '' } : undefined)],
    [hashtag, ([, word]) => (labels.has((word ?? '').toLowerCase()) ? { kind: 'label', id: (word ?? '').toLowerCase() } : undefined)],
  ]
  const found: { readonly start: number; readonly end: number; readonly tag: Tag }[] = []
  let at = 0
  for (const [index, part] of text.split(code).entries()) {
    if (index % 2 === 0) {
      for (const { start, end, id } of typedNames(part, names)) found.push({ start: at + start, end: at + end, tag: { kind: id === 'person' ? 'person' : 'agent', id } })
      for (const [pattern, read] of finders)
        for (const match of part.matchAll(pattern)) {
          const tag = read(match)
          if (tag !== undefined) found.push({ start: at + match.index, end: at + match.index + match[0].length, tag })
        }
    }
    at += part.length
  }
  const parts: Part[] = []
  let from = 0
  for (const { start, end, tag } of found.sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (start < from) continue
    if (start > from) parts.push({ text: text.slice(from, start) })
    parts.push({ text: text.slice(start, end), tag })
    from = end
  }
  if (from < text.length) parts.push({ text: text.slice(from) })
  return parts
}

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const startsWords = (text: string, wanted: string) => {
  // How far into `wanted` the words so far can reach. Each word goes on from every one of those places once, so a long title costs no more than its length.
  const reached = new Set([0])
  for (const word of text.toLowerCase().split(/[^\p{L}\p{N}]+/u))
    for (const from of [...reached]) for (let size = 0; size < word.length && word[size] === wanted[from + size]; size++) reached.add(from + size + 1)
  return reached.has(wanted.length)
}

const closeness = (text: string, wanted: string, worst: number): number | undefined => {
  const squashed = squash(text)
  if (wanted === '') return 1
  if (squashed === wanted) return 0
  if (squashed.startsWith(wanted)) return 1
  if (squashed.includes(wanted)) return 2
  return worst >= 3 && startsWords(text, wanted) ? 3 : undefined
}

/** A longer text after an @ is a sentence, so no typo is looked for in it. */
const longestTypo = 40

/** What matches a query, the closest first. Only when nothing does, what matches it with a typo. */
export const ranked = <Each>(query: string, rows: readonly Each[], textOf: (row: Each) => string, newer: (a: Each, b: Each) => number, worst = 3) => {
  const wanted = squash(query)
  const close = rows
    .map((row) => ({ row, score: closeness(textOf(row), wanted, worst) }))
    .filter((each): each is { row: Each; score: number } => each.score !== undefined && each.score <= worst)
    .sort((a, b) => a.score - b.score || newer(a.row, b.row))
    .map((each) => each.row)
  return close.length > 0 || worst < 3 || wanted.length < 4 || query.length > longestTypo ? close : near(rows, textOf, query).sort(newer)
}

const mostThreads = 50

/** How many agents that do not run the list shows, because most of the names on a computer are of ended ones. */
const mostEnded = 5

/** Every agent the Board knows, by the name its chips show, with the session it runs now, if any. */
export const agentsNamed = <Each extends Mentionable>(names: readonly Named[], sessions: readonly Each[]): { readonly id: string; readonly name: string; readonly session: Each | undefined }[] => {
  const running = new Map<string, Each>()
  for (const session of sessions) {
    const known = running.get(mentionIdOf(session))
    if (known === undefined || better(session, known)) running.set(mentionIdOf(session), session)
  }
  return names.filter(({ id }) => id !== 'person').map(({ id, name }) => ({ id, name, session: running.get(id) }))
}

export const choicesFor = (query: string, known: Known, now: Date, picks: Picks = {}): Choice[] => {
  const wanted = query.trim()
  const everyone = agentsNamed(known.names, known.sessions)
  const running = ranked(
    wanted,
    everyone.flatMap(({ session, ...agent }) => (session === undefined ? [] : [{ ...agent, session }])),
    (agent) => agent.name,
    byPicks(picks, (agent) => `agent:${agent.id}`, ({ session: a }, { session: b }) => Number(orchestrates(b)) - Number(orchestrates(a)) || Number(isRoot(b)) - Number(isRoot(a)) || b.lastAt.localeCompare(a.lastAt)),
  )
  const ended = squash(wanted) === '' ? [] : ranked(wanted, everyone.filter((agent) => agent.session === undefined), (agent) => agent.name, byPicks(picks, (agent) => `agent:${agent.id}`, (a, b) => a.name.length - b.name.length), 2).slice(0, mostEnded)
  const agents = [...running, ...ended].map(
    ({ id, name, session }): Choice => ({
      group: 'Agents',
      kind: 'agent',
      id,
      label: name,
      detail: session === undefined ? 'Not running' : [projectNameOf(session), session.device?.name].filter(Boolean).join(' · '),
      written: mentionOf(id),
      isWorking: session?.process?.status === 'working' || session?.process?.status === 'busy',
    }),
  )
  const people = wanted === '' ? [] : ranked(wanted, known.names.filter(({ id }) => id === 'person'), ({ name }) => name, () => 0, 1).map(({ id, name }): Choice => ({ group: 'People', kind: 'person', id, label: name, detail: '', written: mentionOf(id) }))
  const projectKeys = [...new Set(known.sessions.flatMap((session) => keyOf(session.repository) ?? []))].sort()
  const projects = ranked(wanted, projectKeys, (key) => key.split('/').at(-1) ?? key, byPicks(picks, (key) => `project:${key}`, () => 0)).map((key): Choice => ({ group: 'Projects', kind: 'project', id: key, label: key.split('/').at(-1) ?? key, detail: key.split('/')[0] ?? '', written: `@project:${key}` }))
  const channels = ranked(wanted, [...known.channels].sort(), (path) => path, byPicks(picks, (path) => `channel:${path}`, () => 0)).map((path): Choice => ({ group: 'Channels', kind: 'channel', id: path, label: path, detail: '', written: `@channel:${path}` }))
  const threads =
    wanted === ''
      ? []
      : ranked(wanted, known.threads, (each) => each.title, byPicks(picks, (each) => `thread:${each.id}`, (a, b) => b.at.localeCompare(a.at)), 2)
          .slice(0, mostThreads)
          .map((each): Choice => ({ group: 'Threads', kind: 'thread', id: each.id, label: each.title, detail: [channelLabel(each.channel), each.stage, timeLabel(each.at, { now })].filter(Boolean).join(' · '), written: `@${each.id}` }))
  return [...agents, ...people, ...projects, ...channels, ...threads]
}

const labels = new WeakMap<Known, { readonly names: readonly string[]; readonly titles: readonly string[] }>()

/** Whether the name of anything the @ list holds starts with these letters. A thread's title counts only once a space is typed. This runs before a typed letter is drawn, so it ranks nothing. */
export function startsName(typed: string, known: Known): boolean {
  let held = labels.get(known)
  if (held === undefined) {
    const projects = known.sessions.flatMap((session) => keyOf(session.repository)?.split('/').at(-1) ?? [])
    held = { names: [...known.names.map(({ name }) => name), ...projects, ...known.channels].map((name) => name.toLowerCase()), titles: known.threads.map(({ title }) => title.toLowerCase()) }
    labels.set(known, held)
  }
  const wanted = typed.toLowerCase()
  const starts = (label: string) => label.startsWith(wanted)
  return held.names.some(starts) || (/\s/.test(typed) && held.titles.some(starts))
}

export const matchIn = (label: string, query: string): readonly [number, number] | undefined => {
  const at = query === '' ? -1 : label.toLowerCase().indexOf(query.toLowerCase())
  return at === -1 ? undefined : [at, at + query.length]
}
