import { useQuery, type QueryKey, type UseQueryOptions, type UseQueryResult } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { isGuest, mustSignIn } from './account.js'
import { noticeRefused } from '../components/notice.js'
import { isCurrent } from './lists.js'
import { numbered, numberOf } from './number.js'
import { queryClient } from './query.js'

/**
 * T3 Code's `threadCommandQueue.ts`: a list on screen is the server's answer with the changes it does not hold yet drawn on top.
 * A refused change is taken off. An accepted one stays until each answer has reached its number.
 */

/** What a change does to the answers under a query key. It gives the same object back when the answer already shows it. */
export type Draw = { readonly key: QueryKey; readonly isExact?: boolean; /** The drawing is all the write changes, so an accepted one goes into the answer, and nothing is read again. */ readonly isWhole?: boolean; readonly draw: (data: any, key: QueryKey) => unknown }

type Change = { readonly draws: readonly Draw[]; number: number | undefined }

let changes: readonly Change[] = []

let version = 0

const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener))

const matches = ({ key, isExact }: Draw, queryKey: QueryKey) => (isExact !== true || key.length === queryKey.length) && key.every((part, index) => part === queryKey[index])

const isAbove = ({ number }: Change, data: unknown) => number === undefined || number > numberOf(data)

const drawnBy = (change: Change, queryKey: QueryKey, data: unknown): unknown => change.draws.reduce((drawn, each) => (matches(each, queryKey) ? each.draw(drawn, queryKey) : drawn), data)

export const drawn = <Data>(queryKey: QueryKey, data: Data): Data => changes.reduce<unknown>((now, change) => (isAbove(change, data) ? drawnBy(change, queryKey, now) : now), data) as Data

export function redraw(): void {
  settle()
  version += 1
  for (const listener of [...listeners]) listener()
}

const lacks = (change: Change, queryKey: QueryKey, data: unknown) => data !== undefined && isAbove(change, data) && drawnBy(change, queryKey, data) !== data

/** Forgets each accepted change that every answer on this page holds. One that nobody looks at takes the change now, and is read again when it is opened. */
function settle(): void {
  const cached = queryClient.getQueryCache().getAll()
  const isDone = (change: Change) => change.number !== undefined && !cached.some((query) => (query.isActive() || isCurrent(query.queryKey)) && lacks(change, query.queryKey, query.state.data))
  const done = changes.filter(isDone)
  if (done.length === 0) return
  for (const change of done)
    for (const query of cached)
      if (!query.isActive() && lacks(change, query.queryKey, query.state.data)) query.setState({ data: numbered(drawnBy(change, query.queryKey, query.state.data), numberOf(query.state.data)), isInvalidated: true })
  changes = changes.filter((change) => !done.includes(change))
}

/** Reads again each open answer that lacks the change and that no stream keeps current. */
function askAgain(change: Change): void {
  for (const query of queryClient.getQueryCache().getAll()) if (query.isActive() && !isCurrent(query.queryKey) && lacks(change, query.queryKey, query.state.data)) void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true })
}

/** Puts an accepted change in the answers its drawing is whole for. */
function takeIn({ draws }: Change): void {
  for (const query of queryClient.getQueryCache().getAll())
    for (const each of draws) {
      const { data } = query.state
      if (each.isWhole === true && data !== undefined && matches(each, query.queryKey)) query.setState({ data: numbered(each.draw(data, query.queryKey), numberOf(data)) })
    }
}

const lanes = new Map<string, Promise<unknown>>()

/** Runs what is sent for one thing in order. */
function inLane<Answer>(lane: string, send: () => Promise<Answer>): Promise<Answer> {
  const sending = (lanes.get(lane) ?? Promise.resolve()).then(send)
  const quiet: Promise<unknown> = sending.catch(() => undefined).then(() => lanes.get(lane) === quiet && lanes.delete(lane))
  lanes.set(lane, quiet)
  return sending
}

/** Draws a change at once, and sends it. When the server refuses it, it is taken off, and a notice says why, unless nobody pressed for it. */
export async function change<Answer>({ lane, draws, send, refused }: { readonly lane: string; readonly draws: readonly Draw[]; readonly send: () => Promise<Answer>; readonly refused?: string }): Promise<Answer> {
  if (refused !== undefined && isGuest()) await mustSignIn('other')
  const pending: Change = { draws, number: undefined }
  changes = [...changes, pending]
  redraw()
  try {
    const answer = await inLane(lane, send)
    pending.number = numberOf(answer)
    takeIn(pending)
    askAgain(pending)
    return answer
  } catch (error) {
    changes = changes.filter((each) => each !== pending)
    if (refused !== undefined) noticeRefused(refused, error instanceof Error ? error.message : String(error))
    throw error
  } finally {
    redraw()
  }
}

export const pendingCount = (): number => changes.length

/** The changes on their way, so a component draws again as one comes or goes. */
export const usePending = (): number => useSyncExternalStore(subscribe, () => version)

export const withPending = <Options extends { readonly queryKey: QueryKey }>(options: Options) => ({ ...options, select: (data: any) => drawn(options.queryKey, data) })

/** A query with the changes on their way drawn on top of its answer. */
export function useShown<Data, Key extends QueryKey>(options: UseQueryOptions<Data, Error, Data, Key>): UseQueryResult<Data> {
  usePending()
  return useQuery(withPending(options) as unknown as UseQueryOptions<Data, Error, Data, Key>)
}

/** An answer no change draws on leaves all of them as they are, and one read can bring hundreds of those. */
queryClient.getQueryCache().subscribe(({ type, query, ...event }) => {
  if (type === 'updated' && 'action' in event && event.action.type === 'success' && changes.some(({ draws }) => draws.some((each) => matches(each, query.queryKey)))) redraw()
})
