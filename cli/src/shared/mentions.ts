import { outsideQuotes } from './quotes.js'

export type Mentionable = { readonly id: string; readonly title: string; readonly lastAt: string; readonly agent?: string | undefined; readonly repository?: string | undefined; readonly parent?: string | undefined; readonly agentType?: string | undefined }

/** Gives each session the parent the agents listing knows, so an agent is named by its own session, not a fork's. */
export const withParents = <Each extends Mentionable>(sessions: readonly Each[], rows: readonly { readonly id: string; readonly parent: string }[]): Each[] => {
  const parents = new Map(rows.map((row) => [row.id, row.parent]))
  return sessions.map((session) => (session.parent !== undefined || !parents.has(session.id) ? session : { ...session, parent: parents.get(session.id) }))
}

export const isRoot = (session: Mentionable) => session.parent === ''

/** An agent that hands out a project's work, which a person writes to before its builders. */
export const orchestrates = (session: Mentionable) => session.agentType?.endsWith('-orchestrator') === true

/** The session that speaks for an agent: its own session over any fork, then the newest. */
export const better = (a: Mentionable, b: Mentionable) => (isRoot(a) !== isRoot(b) ? isRoot(a) : a.lastAt > b.lastAt)

export type RefKind = 'agent' | 'person' | 'thread' | 'channel' | 'project' | 'time'

export type Ref = { readonly kind: RefKind; readonly id: string; readonly label?: string | undefined }

export type FoundRef = { readonly kind: string; readonly id: string; readonly start: number; readonly end: number; readonly label?: string | undefined }

/** A name the Board knows, and the one agent or person it means. */
export type Named = { readonly id: string; readonly name: string }

/** Finds a sign from a place on. Each call asks from further on, so it goes through the text once. */
const finder = (text: string, sign: string) => {
  let found = -1
  return (from: number): number => {
    if (found >= from) return found
    const next = text.indexOf(sign, from)
    found = next === -1 ? Infinity : next
    return found
  }
}

/** A text cut at parts of it: what stands around them at the even places, and the parts themselves at the odd ones. `endOf` says where the part that may open at a place ends. */
const cutAt = (text: string, opens: RegExp, endOf: (at: number, sign: string) => number | undefined): string[] => {
  const parts: string[] = []
  let from = 0
  for (const { 0: sign, index } of text.matchAll(opens)) {
    const end = index < from ? undefined : endOf(index, sign)
    if (end === undefined) continue
    parts.push(text.slice(from, index), text.slice(index, end))
    from = end
  }
  return [...parts, text.slice(from)]
}

/** A text cut at its code, in a block or in a line. */
const aroundCode = (text: string): string[] => {
  const [fence, tick, line] = [finder(text, '```'), finder(text, '`'), finder(text, '\n')]
  return cutAt(text, /`/g, (at) => {
    if (text.startsWith('```', at) && fence(at + 3) !== Infinity) return fence(at + 3) + 3
    const end = tick(at + 1)
    return end !== Infinity && line(at) > end ? end + 1 : undefined
  })
}

/** A text cut at its links and its tags. */
const aroundLinks = (text: string): string[] => {
  const [bracket, round, tag] = [finder(text, ']'), finder(text, ')'), finder(text, '>')]
  return cutAt(text, /!?\[|</g, (at, sign) => {
    if (sign === '<') return tag(at) === Infinity ? undefined : tag(at) + 1
    const words = bracket(at)
    return text[words + 1] !== '(' || round(words) === Infinity ? undefined : round(words) + 1
  })
}

const exact = /@\[person\+([^\]\s]+)\]/g
const person = /@\[person\]/g
const handle = /(?<![\w@.-])@([0-9a-f]{8})(?![\w-])/g
const named = /(?<![\w#&/@])[#@](channel|project):([\w-]+(?:[./][\w-]+)*)/g
const slashed = /(?<=^|[\s("])\/([\w-]+(?::[\w-]+)*)(?![\w/:-]|\.\w)/g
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
  aroundCode(text)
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

const codeRanges = (text: string): (readonly [number, number])[] => {
  const ranges: (readonly [number, number])[] = []
  let at = 0
  for (const [index, part] of aroundCode(text).entries()) {
    if (index % 2 === 1) ranges.push([at, at + part.length])
    at += part.length
  }
  return ranges
}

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

const tagged = /@\[person(?:\+([^\]\s]+))?\]/g

/** The references the Board gives a text's tags, from the directory the page holds, so a post drawn before the Board answers names each tag as the answer will. */
export const referencesOf = (text: string, directory: readonly Named[]): FoundRef[] => {
  const names = new Map(directory.map(({ id, name }) => [id, name]))
  const code = codeRanges(text)
  return [...text.matchAll(tagged)].flatMap(({ 0: whole, 1: agent, index }) => {
    const id = agent ?? 'person'
    const label = names.get(id)
    if (label === undefined || code.some(([start, end]) => index >= start && index < end)) return []
    return [{ kind: id === 'person' ? 'person' : 'agent', id, start: index, end: index + whole.length, label }]
  })
}

const linkPlain = (text: string, isNamedToo: boolean): string => outsideCode(text, (part) => eachRef(part, linked, isNamedToo))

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

/** Changes a text outside its code, its links, and its tags. */
export const outsideLinks = (text: string, change: (part: string) => string): string =>
  outsideCode(text, (part) => aroundLinks(part).map((each, index) => (index % 2 === 1 ? each : change(each))).join(''))

export const skillHref = '#skill/'

/** Links each `/name` that is a known Skill, outside code, links, and tags. */
export const linkSkills = (text: string, skills: ReadonlyMap<string, unknown>): string =>
  skills.size === 0 ? text : outsideLinks(text, (part) => part.replace(slashed, (whole, name: string) => (skills.has(name) ? `[${whole}](${skillHref}${name})` : whole)))

const newest = <Each extends Mentionable>(sessions: readonly Each[]): Each | undefined => sessions.reduce<Each | undefined>((best, each) => (best === undefined || better(each, best) ? each : best), undefined)

export const sessionOf = <Each extends Mentionable>(id: string, sessions: readonly Each[]): Each | undefined =>
  newest(id.startsWith('ag_') ? sessions.filter((session) => session.agent === id) : sessions.filter((session) => session.id.slice(0, 8) === id.slice(0, 8)))

export const nameOf = (id: string, sessions: readonly Mentionable[]): string => sessionOf(id, sessions)?.title ?? id.slice(0, 8)

export const mentionIdOf = (session: Mentionable) => session.agent ?? session.id

export const mentionOf = (id: string) => (id === 'person' ? '@[person]' : `@[person+${id}]`)

/** A longer name is the first prompt of a session nobody named, which nobody types whole. */
const longestTyped = 200

type Lookup = { readonly idOf: ReadonlyMap<string, string>; readonly longest: number; readonly lengths: readonly number[] }

const lookups = new WeakMap<readonly Named[], Lookup>()

/** The names by their lowercase form, built once for each read of the directory. */
const lookupOf = (names: readonly Named[]): Lookup => {
  const known = lookups.get(names)
  if (known !== undefined) return known
  const idOf = new Map(names.map(({ id, name }) => [name.toLowerCase(), id]))
  const lengths = [...new Set([...idOf.keys()].map((name) => name.length))].filter((length) => length > 0 && length <= longestTyped).sort((a, b) => b - a)
  const lookup = { idOf, lengths, longest: lengths[0] ?? 0 }
  lookups.set(names, lookup)
  return lookup
}

const atSign = /(?<![\w@.-])@(?=[^\s@[])/g

/** What can stand right after a name: a letter, a path, or a file's ending makes it another word. */
const goesOn = /^(?:[\w#/-]|\.\w)/

type TypedName = { readonly start: number; readonly end: number; readonly id: string }

/** Each `@name` of a text that the directory knows, as the longest name it can be. */
function typedNames(text: string, names: readonly Named[]): TypedName[] {
  const { idOf, lengths, longest } = lookupOf(names)
  const found: TypedName[] = []
  for (const { index } of text.matchAll(atSign)) {
    if (index < (found.at(-1)?.end ?? 0)) continue
    const line = /^.*/.exec(text.slice(index + 1, index + 1 + longest))![0].toLowerCase()
    for (const size of lengths) {
      if (size > line.length) continue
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

/** A # and a word, which labels its post when the word is a defined one. */
export const hashtag = /(?<![\w#/&[])#([a-z][a-z0-9-]*)(?![\w:/-])/gi

/** Whether a Skill or a hashtag, written as `name`, still reads as one between the letters `before` and `after`, as the sent message reads it. */
export const standsAlone = (kind: 'skill' | 'label', before: string, name: string, after: string): boolean => {
  const pattern = kind === 'skill' ? slashed : hashtag
  return [...`${before}${name}${after}`.matchAll(new RegExp(pattern.source, pattern.flags))].some((match) => match.index === before.length && match[0].length === name.length)
}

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
  for (const [index, part] of aroundCode(text).entries()) {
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
