import { create } from 'zustand'
import type { BoardMessage } from '../../shared/board.js'
import { closed as closedIn, forgot, opened as openedIn, openedOver, raised, steppedBack, type Overlay, type PaneStack } from '../../shared/overlay.js'
import { useOverlay } from './overlay.js'
import { tabStore } from './storage.js'

export type PaneName = 'thread' | 'search'

const key = 'cmod-web-ui:panes'

useOverlay.setState({ before: JSON.parse(tabStore.getItem(key) ?? '[]') as PaneStack })

/** Where the panes stand in the page. */
export const usePanePlace = create<{ readonly place: HTMLElement | null }>(() => ({ place: null }))

const now = () => useOverlay.getState()

const setPanes = (next: Overlay<BoardMessage>) => (tabStore.setItem(key, JSON.stringify(next.stack)), useOverlay.setState(next))

/** Brings a pane on top. */
export const raise = (name: PaneName): void => setPanes(raised(now(), name))

/** A pane is there, or shows something else. */
export const opened = (name: PaneName): void => setPanes(openedIn(now(), name))

export const closed = (name: PaneName): void => setPanes(closedIn(now(), name))

const fileKeys = ['file', 'line', 'from', 'diff', 'version'] as const

/** The open file of an address. It stands beside a thread, so opening or closing one leaves it. */
export const fileIn = (search: object): Readonly<Record<string, unknown>> => Object.fromEntries(fileKeys.flatMap((key) => (key in search ? [[key, (search as Record<string, unknown>)[key]]] : [])))

const withFileOf = (address: string, now: string): string => {
  const to = new URL(address, location.origin)
  const open = new URLSearchParams(now)
  for (const key of fileKeys) {
    const value = open.get(key)
    if (value === null) to.searchParams.delete(key)
    else to.searchParams.set(key, value)
  }
  return to.pathname + to.search
}

const threadIn = (address: string) => new URL(address, location.origin).searchParams.get('thread') ?? ''

/** Opens a thread over the pane on top, and keeps the one that was read where it stands. */
export const openThreadOver = (): void => setPanes(openedOver(now(), 'thread', location.pathname + location.search))

/** Closes the thread on top and gives the address of the one that was read before it, if one waits under a pane. The open file stays. */
export function threadBefore(): string | undefined {
  const found = steppedBack(now(), 'thread')
  if (found === undefined) return undefined
  setPanes(found.overlay)
  return withFileOf(found.address, location.search)
}

/** Whether a thread waits under a pane, so what a person had open in it is kept. */
export const isWaiting = (thread: string): boolean => now().stack.some(({ address }) => address !== undefined && threadIn(address) === thread)

/** Forgets the threads that wait, once a person went to a place with no thread, and names them. */
export function forgetWaiting(): readonly string[] {
  const { overlay, addresses } = forgot(now())
  if (addresses.length > 0) setPanes(overlay)
  return addresses.map(threadIn)
}

export const setPlace = (place: HTMLElement | null): void => usePanePlace.setState({ place })

export const topPane = (): string | undefined => now().stack.at(-1)?.name
