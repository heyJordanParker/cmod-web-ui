import { useSyncExternalStore } from 'react'
import { back, inPlace, onTop, over, without, type PaneStack } from '../../shared/pane-stack.js'

export type PaneName = 'thread' | 'search'

const key = 'cmod-web-ui:panes'

/** The panes this page had before a refresh, or that a thread coming back finds, until a person opens one. */
let before = JSON.parse(sessionStorage.getItem(key) ?? '[]') as PaneStack

let now: { readonly stack: PaneStack; readonly place: HTMLElement | null } = { stack: [], place: null }

const listeners = new Set<() => void>()

function set(change: Partial<typeof now>): void {
  now = { ...now, ...change }
  for (const listener of listeners) listener()
}

const setStack = (stack: PaneStack) => (sessionStorage.setItem(key, JSON.stringify(stack)), set({ stack }))

/** Brings a pane on top. */
export function raise(name: PaneName): void {
  before = []
  setStack(onTop(now.stack, name))
}

/** A pane is there, or shows something else. */
export function opened(name: PaneName): void {
  setStack(inPlace(now.stack, before, name))
  if (before.every((each) => now.stack.some((open) => open.name === each.name && open.address === each.address))) before = []
}

export const closed = (name: PaneName): void => setStack(without(now.stack, name))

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
export function openThreadOver(): void {
  before = []
  setStack(over(now.stack, 'thread', location.pathname + location.search))
}

/** Closes the thread on top and gives the address of the one that was read before it, if one waits under a pane. The open file stays. */
export function threadBefore(): string | undefined {
  const found = back(now.stack, 'thread')
  if (found === undefined) return undefined
  before = found.stack
  setStack(found.stack)
  return withFileOf(found.address, location.search)
}

/** Whether a thread waits under a pane, so what a person had open in it is kept. */
export const isWaiting = (thread: string): boolean => now.stack.some(({ address }) => address !== undefined && threadIn(address) === thread)

/** Forgets the threads that wait, once a person went to a place with no thread, and names them. */
export function forgetWaiting(): readonly string[] {
  const waiting = now.stack.flatMap(({ address }) => (address === undefined ? [] : [threadIn(address)]))
  if (waiting.length > 0) setStack(now.stack.filter(({ address }) => address === undefined))
  return waiting
}

/** Where the panes stand in the page. */
export const setPlace = (place: HTMLElement | null): void => set({ place })

export const usePanes = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => now,
  )

export const topPane = (): string | undefined => now.stack.at(-1)?.name
