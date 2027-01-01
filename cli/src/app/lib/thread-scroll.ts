import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { z } from 'zod'
import { isWaiting } from './panes.js'
import { tabStore } from './storage.js'

/** Where a thread stands: at its end, or with a post this far under the top edge. */
const placeSchema = z.union([z.literal('end'), z.object({ post: z.string(), from: z.number() })])

type Place = z.infer<typeof placeSchema>

const prefix = 'cmod-web-ui:post:'

const nearEnd = 48

/** Where a thread stood when the person left it or refreshed the page. */
export function placeIn(place: string): Place | undefined {
  const kept = tabStore.getItem(prefix + place)
  return kept === null ? undefined : placeSchema.safeParse(JSON.parse(kept)).data
}

const topOf = (element: HTMLElement, post: Element) => post.getBoundingClientRect().top - element.getBoundingClientRect().top

/** The post at the top of the screen, and how far it stands from the edge. */
function placeOf(element: HTMLElement): Place | undefined {
  for (const post of element.querySelectorAll('[data-message-id]')) {
    const { height } = post.getBoundingClientRect()
    const from = topOf(element, post)
    if (from + height > 0) return { post: post.getAttribute('data-message-id') ?? '', from }
  }
  return undefined
}

/** The rows a thread draws, by their place in it. */
export type ThreadRows = { readonly count: number; readonly key: (index: number) => string; readonly size: (index: number) => number; readonly indexOf: (post: string) => number }

/**
 * Opens a thread at its place, and keeps it there. Only the rows near the screen are on the page, so a thread of any length opens and scrolls as a short one does. The virtualizer holds the row being read in place while rows above it grow or arrive, the same in Safari, and follows the end while the person stands there.
 * `opensAt` is the post a thread opens at, or null for its end. A refresh opens it where it stood.
 */
export function useThreadScroll(ref: RefObject<HTMLDivElement | null>, list: RefObject<HTMLDivElement | null>, place: string, rows: ThreadRows, { isReady, opensAt }: { readonly isReady: boolean; readonly opensAt: { readonly post: string } | null }) {
  /** Whether the person pressed something that opens in place, so what arrives at the end does not move it. A scroll of theirs ends it. */
  const still = useRef(false)
  /** Where the thread opens is on the page, so it shows only once it stands there and never moves under the reader. */
  const [placed, setPlaced] = useState<string>()
  const [margin, setMargin] = useState(0)
  useLayoutEffect(() => setMargin(list.current?.offsetTop ?? 0))
  const virtualizer = useVirtualizer({
    count: isReady ? rows.count : 0,
    getScrollElement: () => ref.current,
    estimateSize: rows.size,
    getItemKey: rows.key,
    scrollMargin: margin,
    overscan: 6,
    anchorTo: 'end',
    followOnAppend: !still.current,
    scrollEndThreshold: nearEnd,
  })
  useLayoutEffect(() => {
    const element = ref.current
    if (element == null || !isReady) return
    const start = placeIn(place) ?? (opensAt === null ? 'end' : { post: opensAt.post, from: undefined })
    const index = start === 'end' ? -1 : rows.indexOf(start.post)
    const onSettled = () => setPlaced(place)
    if (start === 'end' || index === -1) virtualizer.scrollToEnd({ onSettled })
    else if (start.from !== undefined) {
      const { from } = start
      virtualizer.scrollToIndex(index, { align: 'start', onSettled: () => virtualizer.scrollBy(-from, { onSettled }) })
    }
    else
      virtualizer.scrollToIndex(index, {
        align: 'center',
        onSettled: () => {
          if ((virtualizer.measurementsCache[index]?.size ?? 0) > element.clientHeight) virtualizer.scrollToIndex(index, { align: 'start', onSettled })
          else onSettled()
        },
      })
    const scrolled = () => (still.current = false)
    const keep = () => {
      const kept = element.scrollHeight - element.scrollTop - element.clientHeight < nearEnd ? 'end' : placeOf(element)
      if (kept !== undefined) tabStore.setItem(prefix + place, JSON.stringify(kept))
    }
    element.addEventListener('wheel', scrolled, { passive: true })
    element.addEventListener('touchmove', scrolled, { passive: true })
    window.addEventListener('pagehide', keep)
    return () => {
      keep()
      element.removeEventListener('wheel', scrolled)
      element.removeEventListener('touchmove', scrolled)
      window.removeEventListener('pagehide', keep)
    }
  }, [place, isReady])
  return {
    virtualizer,
    isPlaced: isReady && placed === place,
    /** Goes to the end, and follows it from now on, as after a sent reply. */
    toEnd: useCallback(() => {
      still.current = false
      virtualizer.scrollToEnd()
    }, [virtualizer]),
    /** Keeps the page still, so what the person pressed opens or folds where it is. */
    stay: useCallback(() => {
      still.current = true
    }, []),
  }
}

/** Where a tab keeps which replies are open at a place of a thread, so a refresh finds them. A link to another post starts anew, with the way down to it open. */
export const foldsKey = (place: string) => `cmod-web-ui:folds:${place}`

/** Forgets where a person stood in a thread, and what they opened there. */
export function forgetThread(thread: string): void {
  for (const key of tabStore.keys()) if (key.startsWith(`${prefix}${thread} `) || key.startsWith(foldsKey(`${thread} `))) tabStore.removeItem(key)
}

/** A thread that waits under a pane keeps its place, and any other one starts fresh. */
export const useLeaving = (thread: string): void =>
  useEffect(
    () => () => {
      if (!isWaiting(thread)) forgetThread(thread)
    },
    [thread],
  )
