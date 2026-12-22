import { useLayoutEffect, useRef, type RefObject } from 'react'

/** T3 Code's sidebar motion: rows that leave fade, and the rest slide into their place. */
const timing = { duration: 150, easing: 'ease-out' } as const

const mostFaded = 40

const travelOf = (height: number) => Math.min(height, 40)

type Place = { readonly top: number; readonly left: number; readonly width: number; readonly height: number }

function createRowMotion(list: HTMLElement) {
  let places: ReadonlyMap<HTMLElement, Place> | undefined
  const leaving = new Set<HTMLElement>()
  const sliding = new Map<HTMLElement, { readonly animation: Animation; readonly from: number }>()
  const leftOf = (row: HTMLElement) => {
    const slide = sliding.get(row)
    return slide === undefined ? 0 : slide.from * (1 - (slide.animation.effect?.getComputedTiming().progress ?? 1))
  }
  const fadeOut = (row: HTMLElement, { top, left, width, height }: Place) => {
    const copy = row.cloneNode(true) as HTMLElement
    for (const each of [copy, ...copy.querySelectorAll('[id], [data-activity]')]) (each.removeAttribute('id'), each.removeAttribute('data-activity'))
    copy.inert = true
    copy.setAttribute('aria-hidden', 'true')
    Object.assign(copy.style, { position: 'absolute', top: `${top + leftOf(row)}px`, left: `${left}px`, width: `${width}px`, height: `${height}px`, pointerEvents: 'none' })
    list.append(copy)
    leaving.add(copy)
    copy.animate([{ opacity: 1 }, { opacity: 0, transform: `translateY(${-travelOf(height)}px)` }], timing).finished.catch(() => undefined).finally(() => (copy.remove(), leaving.delete(copy)))
  }
  const slide = (row: HTMLElement, from: number) => {
    sliding.get(row)?.animation.cancel()
    const animation = row.animate([{ transform: `translateY(${from}px)` }, { transform: 'none' }], timing)
    sliding.set(row, { animation, from })
    animation.finished.catch(() => undefined).finally(() => sliding.get(row)?.animation === animation && sliding.delete(row))
  }
  return (isMoving: boolean) => {
    const rows = [...list.children].filter((each): each is HTMLElement => each instanceof HTMLElement && !leaving.has(each))
    const next = new Map(rows.map((row) => [row, { top: row.offsetTop, left: row.offsetLeft, width: row.offsetWidth, height: row.offsetHeight }]))
    const before = places
    places = next
    if (before === undefined || !isMoving || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const gone = [...before].filter(([row]) => !next.has(row))
    const come = rows.filter((row) => !before.has(row))
    if (gone.length + come.length > mostFaded) return
    for (const [row, place] of gone) fadeOut(row, place)
    for (const row of come) row.animate([{ opacity: 0, transform: `translateY(${-travelOf(row.offsetHeight)}px)` }, { opacity: 1, transform: 'none' }], timing)
    for (const [row, { top }] of next) {
      const was = before.get(row)
      if (was !== undefined && was.top !== top) slide(row, was.top + leftOf(row) - top)
    }
  }
}

/** Moves the rows of a list as they come and go. What a key did moves nothing. */
export function useRowMotion(list: RefObject<HTMLElement | null>, order: string, isStill: RefObject<boolean>): void {
  const motion = useRef<ReturnType<typeof createRowMotion> | undefined>(undefined)
  useLayoutEffect(() => {
    if (list.current === null) return
    motion.current ??= createRowMotion(list.current)
    motion.current(!isStill.current)
    isStill.current = false
  }, [order])
}
