import { browserStore, readingKeys } from './storage.js'

/** What tells a text from another one without keeping all of it. */
const signOf = (text: string): string => `${text.length}\n${text.slice(0, 200)}\n${text.slice(-200)}`

const { note: noted, ended: endedKey } = readingKeys

type Note = { readonly sign: string; readonly at: number }

/** A page that reads for this long has ended. A shorter one may be another tab that reads right now. */
const mostTime = 5000

type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** The texts that ended a page in this version. A note is written before a text is read and taken away after, so one left behind names such a text. */
export function endedIn(shelf: Shelf, keys: readonly string[], version: string, now: number): ReadonlySet<string> {
  const kept = JSON.parse(shelf.getItem(endedKey) ?? 'null') as { readonly version: string; readonly signs: readonly string[] } | null
  const before = kept?.version === version ? kept.signs : []
  const left = keys.filter((key) => key.startsWith(noted)).flatMap((key) => {
    const note = JSON.parse(shelf.getItem(key) ?? 'null') as Note | null
    if (note === null || now - note.at < mostTime) return []
    shelf.removeItem(key)
    return [note.sign]
  })
  if (left.length > 0) shelf.setItem(endedKey, JSON.stringify({ version, signs: [...before, ...left] }))
  return new Set([...before, ...left])
}

let ended: ReadonlySet<string> = new Set()
let here: { readonly shelf: Shelf; readonly key: string } | undefined
let isReading = false

/** Reads the notes the pages before this one left behind. */
export function openReading(version: string): void {
  try {
    ended = endedIn(browserStore, browserStore.keys(), version, Date.now())
    here = { shelf: browserStore, key: noted + crypto.randomUUID() }
  } catch (error) {
    console.error(`cmod-web-ui can not note which text it reads: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Reads a text with a library. One that ended a page is given as it was written, so it ends one page and not each that opens it. */
export function reads<Read>(text: string, read: () => Read, asWritten: () => Read): Read {
  if (ended.size > 0 && ended.has(signOf(text))) return asWritten()
  if (isReading || here === undefined) return read()
  const { shelf, key } = here
  try {
    shelf.setItem(key, JSON.stringify({ sign: signOf(text), at: Date.now() } satisfies Note))
  } catch {
    return read()
  }
  isReading = true
  try {
    return read()
  } finally {
    isReading = false
    shelf.removeItem(key)
  }
}
