import { useQuery, type Query, type QueryKey, type UseQueryOptions, type UseQueryResult } from '@tanstack/react-query'
import { create } from 'zustand'
import { acceptChange, addChange, applyChanges, drawnBy, lacks, matches, refuseChange, settledChanges, type Change, type Draw, type Held } from '../../shared/pending.js'
import { isGuest, mustSignIn } from './account.js'
import { noticeRefused } from '../components/notice.js'
import { isCurrent } from './lists.js'
import { numbered, numberOf } from './number.js'
import { queryClient } from './query.js'

/**
 * T3 Code's `threadCommandQueue.ts`: a list on screen is the server's answer with the changes it does not hold yet drawn on top.
 * A refused change is taken off. An accepted one stays until each answer has reached its number.
 */

export type { Draw }

let changes: readonly Change[] = []

const useVersion = create(() => ({ version: 0 }))

export const drawn = <Data>(queryKey: QueryKey, data: Data): Data => applyChanges(changes, queryKey, data, numberOf(data)) as Data

export function redraw(): void {
  settle()
  useVersion.setState(({ version }) => ({ version: version + 1 }))
}

const held = ({ queryKey, state }: Query): Held => ({ key: queryKey, data: state.data, at: numberOf(state.data) })

/** Forgets each accepted change that every answer on this page holds. One that nobody looks at takes the change now, and is read again when it is opened. */
function settle(): void {
  const cached = queryClient.getQueryCache().getAll()
  const done = settledChanges(changes, cached.filter((query) => query.isActive() || isCurrent(query.queryKey)).map(held))
  if (done.length === 0) return
  for (const change of done)
    for (const query of cached)
      if (!query.isActive() && lacks(change, held(query))) query.setState({ data: numbered(drawnBy(change, query.queryKey, query.state.data), numberOf(query.state.data)), isInvalidated: true })
  changes = changes.filter((change) => !done.includes(change))
}

/** Reads again each open answer that lacks the change and that no stream keeps current. */
function askAgain(change: Change): void {
  for (const query of queryClient.getQueryCache().getAll()) if (query.isActive() && !isCurrent(query.queryKey) && lacks(change, held(query))) void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true })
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
  let pending: Change = { draws, number: undefined }
  changes = addChange(changes, pending)
  redraw()
  try {
    const answer = await inLane(lane, send)
    ;({ changes, accepted: pending } = acceptChange(changes, pending, numberOf(answer)))
    takeIn(pending)
    askAgain(pending)
    return answer
  } catch (error) {
    changes = refuseChange(changes, pending)
    if (refused !== undefined) noticeRefused(refused, error instanceof Error ? error.message : String(error))
    throw error
  } finally {
    redraw()
  }
}

export const pendingCount = (): number => changes.length

/** The changes on their way, so a component draws again as one comes or goes. */
export const usePending = (): number => useVersion((state) => state.version)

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
