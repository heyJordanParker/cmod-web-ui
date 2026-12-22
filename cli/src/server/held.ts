import { changeOf } from '../shared/changes.js'
import type { ServerEvent } from '../shared/schemas.js'

type Held = { readonly read: () => Promise<unknown>; now: unknown; at: number; isRead: boolean; reading: Promise<void> | undefined; isBehind: boolean }

/** The lists kept current at once. One more drops the list asked for longest ago. */
const mostHeld = 60

const held = new Map<string, Held>()

let send: (event: ServerEvent) => void = () => undefined

let isWatched: () => boolean = () => false

/** Where each change goes, and whether a page is there to take it. */
export function sendChanges(to: typeof send, watched: typeof isWatched): void {
  send = to
  isWatched = watched
}

function put(list: string, each: Held, now: unknown): void {
  if (!each.isRead) {
    each.now = now
    each.isRead = true
    return
  }
  const change = changeOf(list, each.now, now)
  if (change === undefined) return
  each.now = now
  each.at += 1
  send({ type: 'rows', list, at: each.at, ...change })
}

function drop(list: string): void {
  held.delete(list)
  send({ type: 'rows', list, at: null, rows: [], gone: [] })
}

function readAgain(list: string, each: Held): Promise<void> {
  if (each.reading !== undefined) {
    each.isBehind = true
    return each.reading
  }
  each.reading = (async () => {
    do {
      each.isBehind = false
      put(list, each, await each.read())
    } while (each.isBehind)
  })().finally(() => (each.reading = undefined))
  return each.reading
}

/** A list and the number of its last change. The first ask reads it, and it is kept current from then on. */
export async function answer<List>(list: string, read: () => Promise<List>): Promise<{ readonly at: number; readonly list: List }> {
  const each = held.get(list) ?? { read, now: undefined, at: Date.now(), isRead: false, reading: undefined, isBehind: false }
  held.delete(list)
  held.set(list, each)
  if (held.size > mostHeld) for (const oldest of [...held.keys()].slice(0, held.size - mostHeld)) drop(oldest)
  if (!each.isRead)
    await readAgain(list, each).catch((error: unknown) => {
      held.delete(list)
      throw error
    })
  return { at: each.at, list: each.now as List }
}

/** Reads each of these lists again and sends what changed. With no page to take it, the next page that asks reads the list. */
export function changed(isChanged: (list: string) => boolean): void {
  for (const [list, each] of held) {
    if (!isChanged(list)) continue
    if (!isWatched()) held.delete(list)
    else
      readAgain(list, each).catch((error: unknown) => {
        console.error(`cmod-web-ui lost the list ${list}: ${error instanceof Error ? error.message : String(error)}`)
        drop(list)
      })
  }
}

/** Changes a list in place, with no read. A read under way runs once more, because it may have missed this. */
export function changeHeld(list: string, change: (now: unknown) => unknown): void {
  const each = held.get(list)
  if (each === undefined) return
  if (!isWatched()) return void held.delete(list)
  if (each.reading !== undefined) each.isBehind = true
  if (each.isRead) put(list, each, change(each.now))
}

export const heldLists = (): string[] => [...held.keys()]

/** The number each list is at, for a page that comes back. */
export const heldAt = (): Record<string, number> => Object.fromEntries([...held].flatMap(([list, each]) => (each.isRead ? [[list, each.at]] : [])))
