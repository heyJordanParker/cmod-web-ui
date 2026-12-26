export type Range = readonly [number, number]

export type HeldLine = { readonly line: number; readonly text: string; readonly places: readonly Range[] }

export type Wanted = { readonly text: string; readonly near: readonly string[]; readonly isCase: boolean; readonly isWord: boolean }

const isLetter = (letter: string | undefined) => letter !== undefined && /[\p{L}\p{N}_]/u.test(letter)

const room = 24

const mostShown = 240

/** Every place a part stands in a line. */
function placesOf(line: string, part: string, isWord: boolean): Range[] {
  const places: Range[] = []
  for (let at = line.indexOf(part); at !== -1; at = line.indexOf(part, at + part.length)) {
    if (!isWord || (!isLetter(line[at - 1]) && !isLetter(line[at + part.length]))) places.push([at, at + part.length])
  }
  return places
}

/** The lines of a text that hold what was searched: the whole of it where it stands together, else the lines that hold the most of its words. */
export function heldLines(text: string, { text: typed, near, isCase, isWord }: Wanted): HeldLine[] {
  const cased = (value: string) => (isCase ? value : value.toLowerCase())
  const whole = cased(typed.trim())
  const words = [...new Set(whole.match(/[\p{L}\p{N}_]+/gu) ?? [])]
  const found: { readonly line: number; readonly text: string; readonly places: Range[]; readonly held: number }[] = []
  let most = 1
  text.split('\n').forEach((line, index) => {
    const read = cased(line)
    const together = placesOf(read, whole, isWord)
    const each = together.length > 0 ? [] : [...words, ...near].map((word) => placesOf(read, word, isWord)).filter((places) => places.length > 0)
    const held = together.length > 0 ? words.length + 1 : each.length
    if (held < most) return
    most = held
    found.push({ line: index + 1, text: line, places: together.length > 0 ? together : each.flat().sort(([a], [b]) => a - b), held })
  })
  return found.filter(({ held }) => held === most).map(({ line, text, places }) => ({ line, ...cut(text, places) }))
}

/** A line that starts shortly before its first place, so a narrow row shows it. */
function cut(text: string, places: readonly Range[]): { readonly text: string; readonly places: readonly Range[] } {
  const first = places[0]?.[0] ?? 0
  const blank = text.length - text.trimStart().length
  const from = first - blank <= room ? blank : Math.max(text.lastIndexOf(' ', first - room / 2) + 1, first - room)
  const lead = from > blank ? '…' : ''
  const shown = text.slice(from, from + mostShown)
  const moved = lead.length - from
  let end = 0
  const kept: Range[] = []
  for (const [a, b] of places) if (a >= from && b <= from + shown.length && a >= end) (kept.push([a + moved, b + moved]), (end = b))
  return { text: lead + shown, places: kept }
}
