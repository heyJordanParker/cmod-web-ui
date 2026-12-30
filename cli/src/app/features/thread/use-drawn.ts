import { useMemo, useEffect, useState, startTransition } from 'react'
import { drawnNext, firstDrawn, isWhole, type Drawn } from '../../../shared/drawn.js'
import { placeIn } from '../../lib/thread-scroll.js'
import { type Line } from '../../../shared/tree.js'

/** A long thread draws around where it opens, and grows to the whole a frame at a time. */
export function useDrawn({ id, place, target, lines, isReady }: { readonly id: string; readonly place: string; readonly target: string | null | undefined; readonly lines: readonly Line[]; readonly isReady: boolean }) {
  const [grown, setGrown] = useState<{ readonly place: string; readonly drawn: Drawn | 'whole' }>()
  const drawn = useMemo((): Drawn => {
    if (grown?.place === place) return grown.drawn === 'whole' ? { from: 0, to: lines.length } : grown.drawn
    const kept = placeIn(place)
    const first = kept === undefined ? target : kept === 'end' ? undefined : kept.post
    const index = lines.findIndex((line) => line.kind === 'post' && line.post.id === first)
    return firstDrawn(lines.length, index !== -1 ? index : first === id ? 0 : undefined)
  }, [grown, place, lines, target])
  useEffect(() => {
    if (!isReady || (grown?.place === place && grown.drawn === 'whole')) return
    const frame = requestAnimationFrame(() => startTransition(() => setGrown({ place, drawn: isWhole(drawn, lines.length) ? 'whole' : drawnNext(drawn, lines.length) })))
    return () => cancelAnimationFrame(frame)
  }, [drawn, isReady, lines.length, place, grown])
  return drawn
}
