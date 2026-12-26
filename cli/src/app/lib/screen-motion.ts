import { useCallback, useRef, useState } from 'react'
import { raise } from './panes.js'
import { cn } from './utils.js'

/** On a phone a thread covers its list, so it slides over it, and back out. The phone's own back swipe already moves the page. */
const isMoved = () => matchMedia('(max-width: 1023px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches

export type Move = { readonly to: 'in' | 'out' | undefined; readonly onEnd: () => void }

/** Moves a thread over its list. `start` runs right before the thread opens or closes, and `shown` holds a closing thread until it is out. */
export function useScreenMotion(open: string | undefined): { readonly shown: string | undefined; readonly start: (next: string | undefined) => void; readonly under: string; readonly move: Move } {
  const [started, setMoving] = useState<{ readonly to: 'in' | 'out'; readonly thread: string } | undefined>(undefined)
  const now = useRef(open)
  now.current = open
  const start = useCallback((next: string | undefined) => {
    if (next !== undefined) raise('thread')
    const thread = next ?? now.current
    if (thread !== undefined && (next === undefined) !== (now.current === undefined) && isMoved()) setMoving({ to: next === undefined ? 'out' : 'in', thread })
  }, [])
  /** The phone's own Back can close a thread that still slides in. It is gone then, and its slide with it. */
  const moving = started?.to === 'in' && started.thread !== open ? undefined : started
  const shown = open ?? (moving?.to === 'out' ? moving.thread : undefined)
  return { shown, start, under: cn(shown !== undefined && moving === undefined && 'max-lg:invisible', moving !== undefined && `screen-under-${moving.to}`), move: { to: moving?.to, onEnd: () => setMoving(undefined) } }
}
