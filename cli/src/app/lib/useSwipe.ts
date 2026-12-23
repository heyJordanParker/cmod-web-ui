import { useRef, type PointerEvent, type PointerEventHandler, type RefObject } from 'react'

/** How far a row goes before letting go acts on it. */
const actsAt = 96

const decidesAt = 10

/** How far a post goes before letting go replies to it, and the furthest it goes. */
const [repliesAt, repliesMost] = [56, 80]

/** What a finger moves by itself: text it selects, or code and tables wider than the screen. */
const isOwnMove = (target: EventTarget) => window.getSelection()?.isCollapsed === false || (target instanceof Element && [...ancestors(target)].some((each) => each.scrollWidth > each.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(each).overflowX)))

function* ancestors(of: Element) {
  for (let each: Element | null = of; each !== null && !each.hasAttribute('data-message-id'); each = each.parentElement) yield each
}

/** Two gestures on one element. */
export const bothHandlers = <One extends object>(one: One, two: { readonly [Name in string]: PointerEventHandler }): One => ({ ...two, ...one, ...Object.fromEntries(Object.entries(two).map(([name, handle]) => [name, (event: PointerEvent) => ((one as Record<string, PointerEventHandler | undefined>)[name]?.(event), handle(event))])) })

/**
 * Drags a row under a finger. To the left it is `away`: let go past `actsAt`, it leaves and `onSwipe` runs. To the right it is `reply`,
 * as in WhatsApp and iMessage: an arrow comes up behind the post, and let go past `repliesAt`, the post comes back and `onSwipe` runs.
 */
export function useSwipe(row: RefObject<HTMLElement | null>, canAct: boolean, onSwipe: () => void, kind: 'away' | 'reply' = 'away') {
  const isReply = kind === 'reply'
  const start = useRef<{ readonly x: number; readonly y: number } | null>(null)
  const isDragging = useRef(false)
  const wasDragged = useRef(false)
  const place = (x: number, isMoving: boolean) => {
    const element = row.current
    if (element === null) return
    element.style.transition = isMoving ? 'none' : 'transform 180ms ease-out'
    element.style.transform = x === 0 ? '' : `translateX(${x}px)`
    const arrow = isReply ? element.parentElement?.querySelector<HTMLElement>('[data-swipe-reply]') : null
    if (arrow != null) arrow.style.opacity = String(Math.min(1, x / repliesAt))
  }
  const end = (event: PointerEvent) => {
    const from = start.current
    start.current = null
    if (from === null || !isDragging.current) return
    isDragging.current = false
    const isPast = event.type === 'pointerup' && (isReply ? event.clientX - from.x > repliesAt : from.x - event.clientX > actsAt)
    if (!isPast || !canAct || isReply) {
      place(0, false)
      if (isPast && canAct) onSwipe()
      return
    }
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
        if (event.pointerType === 'touch' && !(isReply && (!canAct || isOwnMove(event.target)))) start.current = { x: event.clientX, y: event.clientY }
      },
      onPointerMove: (event: PointerEvent) => {
        const from = start.current
        if (from === null) return
        const [x, y] = [event.clientX - from.x, event.clientY - from.y]
        if (!isDragging.current) {
          if (Math.abs(x) < decidesAt && Math.abs(y) < decidesAt) return
          if ((isReply ? x < 0 : x > 0) || Math.abs(y) >= Math.abs(x)) return void (start.current = null)
          isDragging.current = true
          wasDragged.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        place(isReply ? Math.max(0, Math.min(repliesMost, x)) : Math.min(0, x), true)
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  }
}
