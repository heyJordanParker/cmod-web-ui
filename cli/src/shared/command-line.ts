import { ranked, searched } from './known.js'
import { byPicks, type Picks } from './picks.js'

export type Option = { readonly id: string; readonly label: string; readonly hint?: string | undefined; readonly words?: string | undefined }

export type Slot = { readonly prompt: string; readonly options: readonly Option[]; readonly areAgents?: boolean }

export type Command = Option & { readonly group: string; readonly slots: readonly Slot[]; readonly isPlace?: boolean; readonly isEnded?: boolean; readonly run: (picked: readonly Option[]) => unknown }

export type Clause = { readonly command: Command; readonly picked: readonly Option[] }

/** What is typed so far: the finished clauses, and the command whose arguments are being picked. */
export type Line = { readonly clauses: readonly Clause[]; readonly open: Clause | null }

export const emptyLine: Line = { clauses: [], open: null }

const isDone = ({ command, picked }: Clause) => picked.length === command.slots.length

const settled = (line: Line, clause: Clause): Line => (isDone(clause) ? { clauses: [...line.clauses, clause], open: null } : { ...line, open: clause })

export const slotOf = ({ open }: Line): Slot | undefined => open?.command.slots[open.picked.length]

export const pickCommand = (line: Line, command: Command): Line => settled(line, { command, picked: [] })

export const pickOption = (line: Line, option: Option): Line => (line.open === null ? line : settled(line, { ...line.open, picked: [...line.open.picked, option] }))

/** Takes the last chip away and asks for it again. */
export function stepBack({ clauses, open }: Line): Line {
  if (open !== null) return open.picked.length === 0 ? { clauses, open: null } : { clauses, open: { ...open, picked: open.picked.slice(0, -1) } }
  const last = clauses.at(-1)
  if (last === undefined) return { clauses, open }
  const before = clauses.slice(0, -1)
  return last.picked.length === 0 ? { clauses: before, open: null } : { clauses: before, open: { ...last, picked: last.picked.slice(0, -1) } }
}

export const chipsOf = ({ clauses, open }: Line): (readonly Option[])[] => [...clauses, ...(open === null ? [] : [open])].map(({ command, picked }) => [command, ...picked])

export const canRun = ({ clauses, open }: Line): boolean => open === null && clauses.length > 0

/** The key a command or a place counts its picks under. A place's id says what it is. */
export const pickOf = ({ id }: Option): string => (id.includes(':') ? id : `command:${id}`)

const mostSuggested = 5

/** What the menu shows before anything is typed: the few places and commands picked most and latest. */
export const suggested = <Each extends Option>(commands: readonly Each[], picks: Picks): Each[] =>
  commands
    .filter((command) => picks[pickOf(command)] !== undefined)
    .sort(byPicks(picks, pickOf, () => 0))
    .slice(0, mostSuggested)

export function rowsFor(line: Line, commands: readonly Command[], query: string, picks: Picks = {}): readonly (Option & { readonly group?: string })[] {
  const slot = slotOf(line)
  const wordsOf = ({ label, words }: Option) => (words === undefined ? label : `${label} ${words}`)
  if (slot !== undefined) return ranked(query, searched(slot.options, wordsOf), () => 0)
  const used = new Set(line.clauses.map((clause) => clause.command.id))
  const left = commands.filter((command) => !used.has(command.id) && (line.clauses.length === 0 || command.isPlace !== true))
  const newer = byPicks<Command>(picks, pickOf, () => 0)
  const isThread = ({ id }: Command) => id.startsWith('thread:')
  // A thread's title is a sentence, so the first letters of its words match almost anything.
  const rows = [...ranked(query, searched(left.filter((command) => !isThread(command)), wordsOf), newer), ...ranked(query, searched(left.filter(isThread), wordsOf), newer, 2)]
  return [...rows.filter((row) => row.isEnded !== true), ...rows.filter((row) => row.isEnded === true)]
}
