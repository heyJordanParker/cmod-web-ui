import { useRef } from 'react'
import type { BoardMessage } from '../../shared/board.js'

/** Which posts came while this place was open, so only they fade in. The page's own post fades in as it is sent, and not again as the Board takes it. */
export function useArrived(place: string, posts: readonly BoardMessage[] | undefined): (post: BoardMessage) => boolean {
  const first = useRef<{ readonly place: string; readonly ids: ReadonlySet<string> } | undefined>(undefined)
  if (posts !== undefined && first.current?.place !== place) first.current = { place, ids: new Set(posts.map((each) => each.id)) }
  const known = first.current
  return ({ id, by }) => known?.place === place && !known.ids.has(id) && (by.actor !== 'person' || id.startsWith('pending-'))
}
