import type { Query, QueryKey } from '@tanstack/react-query'
import { filterOf, isThreadList, isThreadsList, threadList, threadsList, withChange } from '../../shared/changes.js'
import { attachmentHref, type PictureSize } from '../../shared/pictures.js'
import type { ServerEvent } from '../../shared/schemas.js'
import { numbered, numberOf } from './number.js'
import { queryClient } from './query.js'

type Change = Extract<ServerEvent, { type: 'rows' }>

type Reached = Extract<ServerEvent, { type: 'number' }>

/** The number of the last change each list on this page holds. A list with none is read whole. */
const heldAt = new Map<string, number>()

const recent = new Map<string, (Change | { readonly at: number; readonly number: number; readonly rows?: undefined })[]>()

const mostRecent = 200

export const listKeys = { sessions: ['sessions'], agents: ['sessions', 'agents'], marks: ['board', 'inbox'], activity: ['board', 'inbox', 'activity'] } as const

const keyOf = (list: string): QueryKey => {
  if (isThreadList(list)) return ['board', 'thread', list.slice('thread '.length)]
  if (!isThreadsList(list)) return listKeys[list as keyof typeof listKeys]
  const { channels, labels } = filterOf(list)
  return ['board', 'threads', channels, labels]
}

const nameOf = (queryKey: QueryKey): string | undefined => {
  if (queryKey[0] === 'sessions') return queryKey.length === 1 ? 'sessions' : queryKey.length === 2 && queryKey[1] === 'agents' ? 'agents' : undefined
  if (queryKey[0] !== 'board') return undefined
  if (queryKey[1] === 'thread' && queryKey.length === 3) return threadList(queryKey[2] as string)
  if (queryKey[1] === 'threads') return threadsList(queryKey[2] as string[], queryKey[3] as string[])
  if (queryKey[1] === 'inbox') return queryKey.length === 2 ? 'marks' : queryKey.length === 3 && queryKey[2] === 'activity' ? 'activity' : undefined
  return undefined
}

/** Whether the stream keeps this answer current now. */
export const isCurrent = (queryKey: QueryKey): boolean => heldAt.has(nameOf(queryKey) ?? '')

export const isHeld = ({ queryKey }: Pick<Query, 'queryKey'>): boolean => nameOf(queryKey) !== undefined

/** Reads a whole list, with the changes that came while it was read. */
export const wholeList = (list: string, ask: () => Promise<{ readonly at: number | null; readonly number: number | null; readonly list: unknown }>) => async (): Promise<any> => {
  const answer = await ask()
  if (answer.at === null) return numbered(answer.list, numberOf(answer))
  let { at, number, list: value } = answer
  for (const change of recent.get(list) ?? []) {
    if (change.rows !== undefined && change.at === at + 1) {
      value = withChange(list, value, change)
      at = change.at
    }
    if (change.at === at) number = Math.max(number ?? 0, change.number ?? 0)
  }
  heldAt.set(list, at)
  return numbered(value, number ?? 0)
}

/** How a list kept current by its changes is asked for: whole when this page has no number for it, and never because time went by. */
export const heldOptions = (list: string) => ({ staleTime: Infinity, refetchOnMount: () => (heldAt.has(list) ? true : ('always' as const)) })

/** Keeps the posts a thread links and the sizes of its pictures, so its chips and pictures hold their place as they are drawn. */
export function keepBeside(linked: Readonly<Record<string, unknown>> = {}, sizes: Readonly<Record<string, PictureSize>> = {}): void {
  for (const [id, post] of Object.entries(linked)) queryClient.setQueryData(['post', id], post)
  for (const [id, size] of Object.entries(sizes)) if (queryClient.getQueryData(['picture', attachmentHref(id)]) === undefined) queryClient.setQueryData(['picture', attachmentHref(id)], size)
}

const readWhole = (list: string): void => {
  heldAt.delete(list)
  void queryClient.invalidateQueries({ queryKey: keyOf(list), exact: true })
}

const remember = (list: string, change: Change | { readonly at: number; readonly number: number }): void => void recent.set(list, [...(recent.get(list) ?? []), change].slice(-mostRecent))

/** Puts a change in the list this page holds. */
export function takeChange(change: Change): void {
  const { list, at } = change
  if (at === null) return readWhole(list)
  remember(list, change)
  const known = heldAt.get(list)
  if (known === undefined || at <= known) return
  if (at !== known + 1) return readWhole(list)
  heldAt.set(list, at)
  if (isThreadList(list)) keepBeside(change.linked, change.rest?.['sizes'] as Record<string, PictureSize> | undefined)
  queryClient.setQueryData(keyOf(list), (value: unknown) => (value === undefined ? undefined : numbered(withChange(list, value, change), change.number ?? 0)))
}

/** These lists hold every write up to this number, though no row changed. */
export function takeNumber({ number, at }: Reached): void {
  for (const [list, listAt] of Object.entries(at)) {
    remember(list, { at: listAt, number })
    reached(list, listAt, number)
  }
}

function reached(list: string, at: number, number: number): void {
  const known = heldAt.get(list)
  if (known === undefined) return
  if (known < at) return readWhole(list)
  queryClient.setQueryData(keyOf(list), (value: unknown) => numbered(value, number))
}

/** The stream is back: each list whose number is not the server's is read whole. */
export function checkLists(at: Readonly<Record<string, { readonly at: number; readonly number: number }>>): void {
  for (const { queryKey, state } of queryClient.getQueryCache().findAll({ predicate: isHeld })) {
    const list = nameOf(queryKey)
    if (list === undefined || state.fetchStatus !== 'idle') continue
    const now = at[list]
    if (now === undefined || heldAt.get(list) !== now.at) readWhole(list)
    else reached(list, now.at, now.number)
  }
}

/** Reads again what no change keeps current. */
export const readAgain = (queryKey: QueryKey): Promise<void> => queryClient.invalidateQueries({ queryKey, predicate: (query) => !isHeld(query) })
