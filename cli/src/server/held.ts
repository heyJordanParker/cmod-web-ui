import { changeOf } from '../shared/changes.js'
import { person } from '../shared/account.js'
import { accountNow, actAs } from './account.js'
import type { ServerEvent } from '../shared/schemas.js'
import { numberNow } from './number.js'

/** `at` counts this list's own changes, so a page sees that one is missing. `number` is the server's, from when the last read of the list began. */
type Held = { readonly read: () => Promise<unknown>; now: unknown; at: number; number: number; isRead: boolean; reading: Promise<void> | undefined; isBehind: boolean }

/** The lists of each account kept current at once. One more drops the list asked for longest ago. */
const mostHeld = 60

const accounts = new Map<string, Map<string, Held>>()

function heldNow(): Map<string, Held> {
  const held = accounts.get(accountNow()) ?? new Map<string, Held>()
  accounts.set(accountNow(), held)
  return held
}

let send: (event: ServerEvent, account: string) => void = () => undefined

let isWatched: (account: string) => boolean = () => false

/** Where each change goes, and whether a page of its account is there to take it. */
export function sendChanges(to: typeof send, watched: typeof isWatched): void {
  send = to
  isWatched = watched
}

function put(list: string, each: Held, now: unknown, number: number): void {
  if (!each.isRead) {
    each.now = now
    each.number = number
    each.isRead = true
    return
  }
  const change = changeOf(list, each.now, now)
  if (change === undefined) return reach({ [list]: each }, number)
  each.now = now
  each.at += 1
  each.number = number
  send({ type: 'rows', list, at: each.at, number, ...change }, accountNow())
}

/** Tells the pages that these lists hold every write up to this number, though no row changed. */
function reach(lists: Readonly<Record<string, Held>>, number: number): void {
  const behind = Object.entries(lists).filter(([, each]) => each.number < number)
  if (behind.length === 0) return
  for (const [, each] of behind) each.number = number
  send({ type: 'number', number, at: Object.fromEntries(behind.map(([list, each]) => [list, each.at])) }, accountNow())
}

function drop(list: string): void {
  heldNow().delete(list)
  send({ type: 'rows', list, at: null, number: null, rows: [], gone: [] }, accountNow())
}

function readAgain(list: string, each: Held): Promise<void> {
  if (each.reading !== undefined) {
    each.isBehind = true
    return each.reading
  }
  each.reading = (async () => {
    do {
      each.isBehind = false
      const number = numberNow()
      put(list, each, await each.read(), number)
    } while (each.isBehind)
  })().finally(() => (each.reading = undefined))
  return each.reading
}

/** A list and the number of its last change. The first ask reads it, and it is kept current from then on. */
export async function answer<List>(list: string, read: () => Promise<List>): Promise<{ readonly at: number; readonly number: number; readonly list: List }> {
  const held = heldNow()
  const each = held.get(list) ?? { read, now: undefined, at: Date.now(), number: 0, isRead: false, reading: undefined, isBehind: false }
  held.delete(list)
  held.set(list, each)
  if (held.size > mostHeld) for (const oldest of [...held.keys()].slice(0, held.size - mostHeld)) drop(oldest)
  if (!each.isRead)
    await readAgain(list, each).catch((error: unknown) => {
      held.delete(list)
      throw error
    })
  return { at: each.at, number: each.number, list: each.now as List }
}

/** Reads each of these lists again and sends what changed. With no page to take it, the next page that asks reads the list. */
export function changed(isChanged: (list: string) => boolean): void {
  for (const account of accounts.keys()) actAs(account, () => changedHere(isChanged))
}

function changedHere(isChanged: (list: string) => boolean): void {
  const held = heldNow()
  for (const [list, each] of held) {
    if (!isChanged(list)) continue
    if (!isWatched(accountNow())) held.delete(list)
    else
      readAgain(list, each).catch((error: unknown) => {
        console.error(`cmod-web-ui lost the list ${list}: ${error instanceof Error ? error.message : String(error)}`)
        drop(list)
      })
  }
}

/** Reads again each list of the account that an accepted write of theirs can change. The rest hold the write as they are. */
export function readAfter(number: number, isChanged: (list: string, now: unknown) => boolean): void {
  const still: Record<string, Held> = {}
  const isRead = new Set<string>()
  for (const [list, each] of heldNow()) {
    if (isChanged(list, each.now)) isRead.add(list)
    else if (each.reading !== undefined) each.isBehind = true
    else if (each.isRead) still[list] = each
  }
  changedHere((list) => isRead.has(list))
  reach(still, number)
}

/** Changes a list in place, with no read. A read under way runs once more, because it may have missed this. A test user's is read again, because it can hold their own change to the same row. */
export function changeHeld(list: string, change: (now: unknown) => unknown): void {
  for (const account of accounts.keys()) if (account !== person) actAs(account, () => changedHere((each) => each === list))
  const held = heldNow()
  const each = held.get(list)
  if (each === undefined) return
  if (!isWatched(accountNow())) return void held.delete(list)
  if (each.reading !== undefined) each.isBehind = true
  if (each.isRead) put(list, each, change(each.now), each.number)
}

export const heldLists = (): string[] => [...new Set([...accounts.values()].flatMap((held) => [...held.keys()]))]

/** The numbers each list is at, for a page that comes back. */
export const heldAt = (): Record<string, { readonly at: number; readonly number: number }> => Object.fromEntries([...heldNow()].flatMap(([list, { isRead, at, number }]) => (isRead ? [[list, { at, number }]] : [])))
