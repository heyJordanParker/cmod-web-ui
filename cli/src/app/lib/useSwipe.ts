import { useRef, type PointerEvent, type RefObject } from 'react'

/** How far a row goes before letting go acts on it. */
const actsAt = 96

const decidesAt = 10

/** Drags a row to the left under a finger. Let go past `actsAt`, it leaves and `onSwipe` runs, or it comes back when `canAct` is false. */
export function useSwipe(row: RefObject<HTMLElement | null>, canAct: boolean, onSwipe: () => void) {
  const start = useRef<{ readonly x: number; readonly y: number } | null>(null)
  const isDragging = useRef(false)
  const wasDragged = useRef(false)
  const place = (x: number, isMoving: boolean) => {
    const element = row.current
    if (element === null) return
    element.style.transition = isMoving ? 'none' : 'transform 180ms ease-out'
    element.style.transform = x === 0 ? '' : `translateX(${x}px)`
  }
  const end = (event: PointerEvent) => {
    const from = start.current
    start.current = null
    if (from === null || !isDragging.current) return
    isDragging.current = false
    const isPast = event.type === 'pointerup' && from.x - event.clientX > actsAt
    if (!isPast || !canAct) return place(0, false)
    place(-(row.current?.offsetWidth ?? 0), false)
    window.setTimeout(onSwipe, 180)
  }
  return {
    /** Whether the press that just ended was a swipe, so it opens nothing. */
    wasSwiped: () => {
      const was = wasDragged.current
      wasDragged.current = false
      return was
    },
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        wasDragged.current = false
        if (event.pointerType === 'touch') start.current = { x: event.clientX, y: event.clientY }
      },
      onPointerMove: (event: PointerEvent) => {
        const from = start.current
        if (from === null) return
        const [x, y] = [event.clientX - from.x, event.clientY - from.y]
        if (!isDragging.current) {
          if (Math.abs(x) < decidesAt && Math.abs(y) < decidesAt) return
          if (x > 0 || Math.abs(y) >= Math.abs(x)) return void (start.current = null)
          isDragging.current = true
          wasDragged.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        place(Math.min(0, x), true)
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  }
}
