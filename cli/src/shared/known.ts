import { channelLabel } from './direct.js'
import { timeLabel } from '@cmodjs/core/references.js'
import { near, wordsIn } from './near.js'
import { better, isRoot, mentionIdOf, mentionOf, orchestrates, type Mentionable, type Named, type Tag } from './mentions.js'
import { byPicks, type Picks } from './picks.js'
import { keyOf } from './project.js'
import { projectNameOf } from './rows.js'

export type Choice = Tag & { readonly label: string; readonly detail: string; readonly written: string; readonly group: string; readonly isWorking?: boolean }

type Working = Mentionable & { readonly cwd: string; readonly device?: { readonly name: string } | undefined; readonly process?: { readonly status?: string | undefined } | undefined }

export type ThreadTitle = { readonly id: string; readonly channel: string; readonly title: string; readonly at: string; readonly stage?: string | undefined }

/** Everything the @ list can hold. It is a new object once any of it changes, and what a search needs of it is made once for each. */
export type Known = {
  readonly names: readonly Named[]
  readonly sessions: readonly Working[]
  readonly channels: readonly string[]
  readonly threads: readonly ThreadTitle[]
}

/** A name is matched over this many letters, as in VS Code, because a longer one is a prompt nobody types. */
const mostLetters = 128

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** A row with the forms of its text that a search looks through. */
export type Searched<Row> = { readonly row: Row; readonly text: string; readonly squashed: string; readonly words: readonly string[] }

export const searched = <Row>(rows: readonly Row[], textOf: (row: Row) => string): Searched<Row>[] =>
  rows.map((row) => {
    const text = textOf(row)
    return { row, text, squashed: squash(text), words: wordsIn(text) }
  })

const byName = <Row>(rows: readonly Row[], nameOf: (row: Row) => string): Searched<Row>[] => searched(rows, (row) => nameOf(row).slice(0, mostLetters))

const startsWords = (words: readonly string[], wanted: string) => {
  // How far into `wanted` the words so far can reach. Each word goes on from every one of those places once, so a long title costs no more than its length.
  const reached = new Set([0])
  for (const word of words)
    for (const from of [...reached])
      for (const [size, letter] of word.split('').entries()) {
        if (letter !== wanted[from + size]) break
        reached.add(from + size + 1)
      }
  return reached.has(wanted.length)
}

const holdsWords = (words: readonly string[], typed: readonly string[]) => typed.every((each) => words.some((word) => word.startsWith(each)))

const closeness = ({ squashed, words }: Searched<unknown>, wanted: string, typed: readonly string[], worst: number): number | undefined => {
  if (wanted === '') return 1
  if (squashed === wanted) return 0
  if (squashed.startsWith(wanted)) return 1
  if (squashed.includes(wanted)) return 2
  if (worst >= 3 && holdsWords(words, typed)) return 3
  return worst >= 4 && startsWords(words, wanted) ? 4 : undefined
}

/** A longer text after an @ is a sentence, so no typo is looked for in it. */
const longestTypo = 40

/**
 * What matches a query, the closest first: the whole name, its start, the letters inside it, each typed word in any order, then the first letters of its words.
 * `worst` is the last of these that counts, from 0 to 4. Only when nothing does, what matches it with a typo.
 * Each comes with how close it is, and a typo is the furthest.
 */
export const scored = <Row>(query: string, rows: readonly Searched<Row>[], newer: (a: Row, b: Row) => number, worst = 4): { readonly row: Row; readonly score: number }[] => {
  const wanted = squash(query.trimStart().slice(0, mostLetters))
  const typed = wordsIn(query.slice(0, mostLetters))
  const close = rows
    .flatMap((each) => {
      const score = closeness(each, wanted, typed, worst)
      return score === undefined || score > worst ? [] : [{ row: each.row, score }]
    })
    .sort((a, b) => a.score - b.score || newer(a.row, b.row))
  if (close.length > 0 || worst < 3 || wanted.length < 4 || query.length > longestTypo) return close
  return near(rows, ({ text }) => text, query).map(({ row }) => ({ row, score: 5 })).sort((a, b) => newer(a.row, b.row))
}

/** The rows of `scored` alone. */
export const ranked = <Row>(query: string, rows: readonly Searched<Row>[], newer: (a: Row, b: Row) => number, worst = 4): Row[] => scored(query, rows, newer, worst).map(({ row }) => row)

const between = '[^\\p{L}\\p{N}]*'

/**
 * Titles that hold what is typed, the closest first: its letters together, then each of its words in any order. Only when none does, those that hold them with a typo.
 * The Board holds thousands of titles and this runs at each letter, so it reads them as they are and makes nothing of them first.
 */
export function titled<Row>(query: string, rows: readonly Row[], titleOf: (row: Row) => string): { readonly row: Row; readonly score: number }[] {
  const typed = wordsIn(query.slice(0, mostLetters))
  if (typed.length === 0) return []
  const together = new RegExp(typed.join('').split('').join(between), 'iu')
  const scoreOf = (title: string) => {
    const at = title.search(together)
    if (at !== -1) return at === 0 ? 1 : 2
    const lower = title.toLowerCase()
    if (!typed.every((word) => lower.includes(word))) return undefined
    return holdsWords(wordsIn(lower), typed) ? 3 : undefined
  }
  const found = rows.flatMap((row) => {
    const score = scoreOf(titleOf(row))
    return score === undefined ? [] : [{ row, score }]
  })
  if (found.length > 0 || typed.join('').length < 4) return found.sort((a, b) => a.score - b.score)
  return near(rows, titleOf, query).map((row) => ({ row, score: 5 }))
}

const mostThreads = 50

/** How many agents that do not run the list shows, because most of the names on a computer are of ended ones. */
const mostEnded = 5

type Agent<Each> = { readonly id: string; readonly name: string; readonly session: Each | undefined }

/** Every agent the Board knows, by the name its chips show, with the session it runs now, if any. */
export const agentsNamed = <Each extends Mentionable>(names: readonly Named[], sessions: readonly Each[]): Agent<Each>[] => {
  const running = new Map<string, Each>()
  for (const session of sessions) {
    const known = running.get(mentionIdOf(session))
    if (known === undefined || better(session, known)) running.set(mentionIdOf(session), session)
  }
  return names.filter(({ id }) => id !== 'person').map(({ id, name }) => ({ id, name, session: running.get(id) }))
}

type Prepared = {
  readonly running: readonly Searched<Agent<Working>>[]
  readonly ended: readonly Searched<Agent<Working>>[]
  readonly people: readonly Searched<Named>[]
  readonly projects: readonly Searched<string>[]
  readonly channels: readonly Searched<string>[]
  readonly threads: readonly Searched<Known['threads'][number]>[]
  readonly starts: readonly string[]
  readonly titles: readonly string[]
}

const prepared = new WeakMap<Known, Prepared>()

function preparedOf(known: Known): Prepared {
  const kept = prepared.get(known)
  if (kept !== undefined) return kept
  const agents = byName(agentsNamed(known.names, known.sessions), (agent) => agent.name)
  const projects = [...new Set(known.sessions.flatMap((session) => keyOf(session.repository) ?? []))].sort()
  const lastPart = (key: string) => key.split('/').at(-1) ?? key
  const made: Prepared = {
    running: agents.filter(({ row }) => row.session !== undefined),
    ended: agents.filter(({ row }) => row.session === undefined),
    people: byName(known.names.filter(({ id }) => id === 'person'), ({ name }) => name),
    projects: byName(projects, lastPart),
    channels: byName([...known.channels].sort(), (path) => path),
    threads: byName(known.threads, ({ title }) => title),
    starts: [...known.names.map(({ name }) => name), ...projects.map(lastPart), ...known.channels].map((name) => name.slice(0, mostLetters).toLowerCase()),
    titles: known.threads.map(({ title }) => title.slice(0, mostLetters).toLowerCase()),
  }
  prepared.set(known, made)
  return made
}

export const choicesFor = (query: string, known: Known, now: Date, picks: Picks = {}): Choice[] => {
  const wanted = query.trim()
  const { running, ended, people, projects, channels, threads } = preparedOf(known)
  const pickedAgent = (otherwise: (a: Agent<Working>, b: Agent<Working>) => number) => byPicks(picks, (agent: Agent<Working>) => `agent:${agent.id}`, otherwise)
  const agents = [
    ...ranked(wanted, running, pickedAgent(({ session: a }, { session: b }) => Number(orchestrates(b!)) - Number(orchestrates(a!)) || Number(isRoot(b!)) - Number(isRoot(a!)) || b!.lastAt.localeCompare(a!.lastAt))),
    ...(squash(wanted) === '' ? [] : ranked(wanted, ended, pickedAgent((a, b) => a.name.length - b.name.length), 2).slice(0, mostEnded)),
  ].map(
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
  return [
    ...agents,
    ...(wanted === '' ? [] : ranked(wanted, people, () => 0, 1)).map(({ id, name }): Choice => ({ group: 'People', kind: 'person', id, label: name, detail: '', written: mentionOf(id) })),
    ...ranked(wanted, projects, byPicks(picks, (key) => `project:${key}`, () => 0)).map((key): Choice => ({ group: 'Projects', kind: 'project', id: key, label: key.split('/').at(-1) ?? key, detail: key.split('/')[0] ?? '', written: `@project:${key}` })),
    ...ranked(wanted, channels, byPicks(picks, (path) => `channel:${path}`, () => 0)).map((path): Choice => ({ group: 'Channels', kind: 'channel', id: path, label: path, detail: '', written: `@channel:${path}` })),
    ...(wanted === '' ? [] : ranked(wanted, threads, byPicks(picks, (each) => `thread:${each.id}`, (a, b) => b.at.localeCompare(a.at)), 2).slice(0, mostThreads)).map(
      (each): Choice => ({ group: 'Threads', kind: 'thread', id: each.id, label: each.title, detail: [channelLabel(each.channel), each.stage, timeLabel(each.at, { now })].filter(Boolean).join(' · '), written: `@${each.id}` }),
    ),
  ]
}

/** Whether the name of anything the @ list holds starts with these letters. A thread's title counts only once a space is typed. This runs before a typed letter is drawn, so it ranks nothing. */
export function startsName(typed: string, known: Known): boolean {
  const { starts, titles } = preparedOf(known)
  const wanted = typed.toLowerCase()
  return starts.some((name) => name.startsWith(wanted)) || (/\s/.test(typed) && titles.some((title) => title.startsWith(wanted)))
}

export const matchIn = (label: string, query: string): readonly [number, number] | undefined => {
  const at = query === '' ? -1 : label.toLowerCase().indexOf(query.toLowerCase())
  return at === -1 ? undefined : [at, at + query.length]
}
