type Range = readonly [number, number]

/** A line of a text that holds what was searched, cut to fit a row, with the places to mark in it. */
export type HeldLine = { readonly line: number; readonly text: string; readonly places: readonly Range[] }

export type Wanted = { readonly text: string; readonly near: readonly string[]; readonly isCase: boolean; readonly isWord: boolean }

/** A search as the pane asks it. `within` and `without` hold projects, folders, channels, and patterns such as `*.ts`, parted by commas. */
export type AskedPlaces = { readonly text: string; readonly isCase: boolean; readonly isWord: boolean; readonly within: string; readonly without: string }

export type FilePlaces = { readonly path: string; readonly name: string; readonly folder: string; readonly lines: readonly HeldLine[]; readonly more: number }

export type ThreadPlaces = { readonly thread: string; readonly channel: string; readonly title: string; readonly at: string; readonly posts: readonly { readonly post: string; readonly author: string; readonly held: HeldLine }[] }

/** One page of a list. `next` says where the next one starts, and `near` holds the words a typo was taken for. */
export type Places<Group> = { readonly groups: readonly Group[]; readonly near: readonly string[]; readonly count: number | null; readonly next: string | null }

export const partsOf = (places: string): readonly string[] => places.split(',').map((place) => place.trim()).filter((place) => place !== '')

const isLetter = (letter: string | undefined) => letter !== undefined && /[\p{L}\p{N}_]/u.test(letter)

const room = 24

const mostShown = 240

function placesOf(line: string, part: string, isWord: boolean): Range[] {
  const places: Range[] = []
  for (let at = line.indexOf(part); at !== -1; at = line.indexOf(part, at + part.length))
    if (!isWord || (!isLetter(line[at - 1]) && !isLetter(line[at + part.length]))) places.push([at, at + part.length])
  return places
}

/** The lines of a text that hold the most of a search: the whole of it, else the most of its words. `held` says how much that is. */
export function heldLines(text: string, { text: typed, near, isCase, isWord }: Wanted): { readonly held: number; readonly lines: readonly HeldLine[] } {
  const cased = (value: string) => (isCase ? value : value.toLowerCase())
  const whole = cased(typed.trim())
  const words = [...new Set(whole.match(/[\p{L}\p{N}_]+/gu) ?? [])]
  let most = 1
  let found: { readonly line: number; readonly text: string; readonly places: readonly Range[] }[] = []
  for (const [index, line] of text.split('\n').entries()) {
    const read = cased(line)
    const together = placesOf(read, whole, isWord)
    const apart = together.length > 0 ? [] : [...words, ...near].map((word) => placesOf(read, word, isWord)).filter((places) => places.length > 0)
    const held = together.length > 0 ? words.length + 1 : apart.length
    if (held < most) continue
    if (held > most) found = []
    most = held
    found.push({ line: index + 1, text: line, places: together.length > 0 ? together : apart.flat().sort(([a], [b]) => a - b) })
  }
  return { held: found.length === 0 ? 0 : most, lines: found.map(({ line, text, places }) => ({ line, ...cut(text, places) })) }
}

/** A line that starts shortly before its first place, so a narrow row shows it. */
function cut(text: string, places: readonly Range[]): { readonly text: string; readonly places: readonly Range[] } {
  const first = places[0]?.[0] ?? 0
  const blank = text.length - text.trimStart().length
  const from = first - blank <= room ? blank : Math.max(text.lastIndexOf(' ', first - room / 2) + 1, first - room)
  const lead = from > blank ? '…' : ''
  const shown = text.slice(from, from + mostShown)
  const moved = lead.length - from
  const kept: Range[] = []
  let end = 0
  for (const [start, stop] of places)
    if (start >= from && stop <= from + shown.length && start >= end) {
      kept.push([start + moved, stop + moved])
      end = stop
    }
  return { text: lead + shown, places: kept }
}
