import type { Query, QueryKey } from '@tanstack/react-query'
import { filterOf, isThreadsList, threadsList, withChange } from '../../shared/changes.js'
import type { ServerEvent } from '../../shared/schemas.js'
import { queryClient } from './query.js'

type Change = Extract<ServerEvent, { type: 'rows' }>

/** The number of the last change each list on this page holds. A list with none is read whole. */
const heldAt = new Map<string, number>()

const recent = new Map<string, Change[]>()

const mostRecent = 200

export const listKeys = { sessions: ['sessions'], agents: ['sessions', 'agents'], marks: ['board', 'inbox'], activity: ['board', 'inbox', 'activity'] } as const

const keyOf = (list: string): QueryKey => {
  if (!isThreadsList(list)) return listKeys[list as keyof typeof listKeys]
  const { channels, labels } = filterOf(list)
  return ['board', 'threads', channels, labels]
}

const nameOf = (queryKey: QueryKey): string | undefined => {
  if (queryKey[0] === 'board' && queryKey[1] === 'threads') return threadsList(queryKey[2] as string[], queryKey[3] as string[])
  const key = JSON.stringify(queryKey)
  return Object.entries(listKeys).find(([, each]) => JSON.stringify(each) === key)?.[0]
}

export const isHeld = ({ queryKey }: Pick<Query, 'queryKey'>): boolean => nameOf(queryKey) !== undefined

/** Reads a whole list, with the changes that came while it was read. */
export const wholeList = (list: string, ask: () => Promise<{ readonly at: number | null; readonly list: unknown }>) => async (): Promise<any> => {
  const answer = await ask()
  if (answer.at === null) return answer.list
  let { at, list: value } = answer
  for (const change of recent.get(list) ?? [])
    if (change.at === at + 1) {
      value = withChange(list, value, change)
      at = change.at
    }
  heldAt.set(list, at)
  return value
}

/** How a list kept current by its changes is asked for: whole when this page has no number for it, and never because time went by. */
export const heldOptions = (list: string) => ({ staleTime: Infinity, refetchOnMount: () => (heldAt.has(list) ? true : ('always' as const)) })

const readWhole = (list: string): void => {
  heldAt.delete(list)
  void queryClient.invalidateQueries({ queryKey: keyOf(list), exact: true })
}

const waiting: Change[] = []

const isSending = () => queryClient.isMutating({ mutationKey: ['send'] }) > 0

function takeWaiting(): void {
  if (isSending()) return void setTimeout(takeWaiting, 100)
  for (const change of waiting.splice(0)) take(change)
}

/** Puts a change in the list this page holds. A change of a thread list waits for a post on its way, which is in the list already. */
export function takeChange(change: Change): void {
  if (!isThreadsList(change.list) || (waiting.length === 0 && !isSending())) return take(change)
  if (waiting.push(change) === 1) setTimeout(takeWaiting, 100)
}

function take(change: Change): void {
  const { list, at } = change
  if (at === null) return readWhole(list)
  recent.set(list, [...(recent.get(list) ?? []), change].slice(-mostRecent))
  const known = heldAt.get(list)
  if (known === undefined || at <= known) return
  if (at !== known + 1) return readWhole(list)
  heldAt.set(list, at)
  queryClient.setQueryData(keyOf(list), (value: unknown) => (value === undefined ? undefined : withChange(list, value, change)))
}

/** The stream is back: each list whose number is not the server's is read whole. */
export function checkLists(at: Readonly<Record<string, number>>): void {
  for (const { queryKey, state } of queryClient.getQueryCache().findAll({ predicate: isHeld })) {
    const list = nameOf(queryKey)
    if (list !== undefined && state.fetchStatus === 'idle' && heldAt.get(list) !== at[list]) readWhole(list)
  }
}

/** Reads again what no change keeps current. */
export const readAgain = (queryKey: QueryKey): Promise<void> => queryClient.invalidateQueries({ queryKey, predicate: (query) => !isHeld(query) })
