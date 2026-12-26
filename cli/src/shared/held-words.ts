type Range = readonly [number, number]

const wordsOf = (query: string): readonly string[] => query.toLowerCase().match(/[^\s"]+/g) ?? []

/** Where the words of a search stand in a text: all of them together, else each one, and each word near them that cmod found. */
export function placesIn(text: string, query: string, near: readonly string[] = []): readonly Range[] {
  const lower = text.toLowerCase()
  const wanted = query.trim().toLowerCase()
  if (wanted === '') return []
  const whole = lower.indexOf(wanted)
  if (whole !== -1) return [[whole, whole + wanted.length]]
  return [...wordsOf(query), ...near.map((word) => word.toLowerCase())]
    .flatMap((word): Range[] => {
      const at = lower.indexOf(word)
      return at === -1 ? [] : [[at, at + word.length]]
    })
    .sort(([a], [b]) => a - b)
    .filter(([start], index, all) => index === 0 || start >= all[index - 1]![1])
}

/** How much of a search a text holds. The whole of it counts most. */
const heldIn = (text: string, query: string, near: readonly string[]): number => (text.toLowerCase().includes(query.trim().toLowerCase()) ? 1000 : placesIn(text, query, near).length)

type Post = { readonly id: string; readonly text: string; readonly createdAt: string; readonly deleted: boolean }

/** The post of a found thread that holds the most of the search, the newest among equals, and its line that does. */
export function postHolding(posts: readonly Post[], query: string, near: readonly string[] = []): { readonly post: string; readonly line: string } | undefined {
  let best: Post | undefined
  let most = 0
  for (const post of posts) {
    const held = post.deleted ? 0 : heldIn(post.text, query, near)
    if (held > 0 && (held > most || (held === most && post.createdAt >= best!.createdAt))) [best, most] = [post, held]
  }
  return best === undefined ? undefined : { post: best.id, line: lineHolding(best.text, query, near) }
}

/** The line of a text that holds the most of a search. */
export function lineHolding(text: string, query: string, near: readonly string[] = []): string {
  let best = ''
  let most = 0
  for (const line of text.split('\n')) {
    const held = heldIn(line, query, near)
    if (held > most) [best, most] = [line, held]
  }
  return best
}

const room = 32

/** A line cut to start shortly before the first word found, so a row shows it. */
export function cutTo(line: string, query: string, near: readonly string[] = []): { readonly text: string; readonly places: readonly Range[] } {
  const first = placesIn(line, query, near)[0]?.[0] ?? 0
  const space = first <= room ? -1 : line.indexOf(' ', first - room)
  const text = first <= room ? line : `…${line.slice(space === -1 || space >= first ? first : space + 1)}`
  return { text, places: placesIn(text, query, near) }
}
