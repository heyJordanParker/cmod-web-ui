import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { z } from 'zod'
import { isWaiting } from './panes.js'

/** Where a thread stands: at its end, or with a post this far under the top edge. */
const placeSchema = z.union([z.literal('end'), z.object({ post: z.string(), from: z.number() })])

type Place = z.infer<typeof placeSchema>

const prefix = 'cmod-web-ui:post:'

const nearEnd = 48

const drawingTakes = 5000

const handled = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

export function heldPlace(place: string): Place | undefined {
  const kept = sessionStorage.getItem(prefix + place)
  return kept === null ? undefined : placeSchema.safeParse(JSON.parse(kept)).data
}

function forgetPlaces(thread: string): void {
  for (const key of Object.keys(sessionStorage)) if (key.startsWith(`${prefix}${thread} `)) sessionStorage.removeItem(key)
}

const postIn = (element: HTMLElement, id: string) => element.querySelector(`[data-message-id="${CSS.escape(id)}"]`)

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

const isAtEnd = (element: HTMLElement) => element.scrollHeight - element.scrollTop - element.clientHeight < nearEnd

/**
 * Holds the post the person reads in its place, whatever is drawn, opened, or posted above and below it.
 * `opensAt` is the post a thread opens at, or null for its end. A refresh opens it where it stood.
 */
export function useHeldPost(ref: RefObject<HTMLElement | null>, place: string, { isReady, opensAt }: { readonly isReady: boolean; readonly opensAt: { readonly post: string; readonly isOnTop?: boolean } | null }) {
  const held = useRef<Place | undefined>(undefined)
  const release = useRef(() => {})
  useLayoutEffect(() => {
    const element = ref.current
    const content = element?.firstElementChild
    if (element == null || content == null || !isReady) return
    held.current = heldPlace(place)
    let isOpening = true
    const open = (): Place | undefined => {
      if (opensAt === null) return 'end'
      const post = postIn(element, opensAt.post)
      if (post === null) return 'end'
      if (opensAt.isOnTop === true) element.scrollTop = 0
      const { height } = post.getBoundingClientRect()
      return { post: opensAt.post, from: opensAt.isOnTop === true ? topOf(element, post) : height > element.clientHeight ? 0 : (element.clientHeight - height) / 2 }
    }
    const settle = () => {
      held.current ??= open()
      if (held.current === undefined) return
      if (held.current === 'end') return void (element.scrollTop = element.scrollHeight)
      const post = postIn(element, held.current.post)
      if (post === null) return
      const moved = topOf(element, post) - held.current.from
      if (Math.abs(moved) >= 0.5) element.scrollTop += moved
    }
    const keep = () => {
      if (!isOpening) held.current = isAtEnd(element) ? 'end' : placeOf(element)
      const kept = isAtEnd(element) ? 'end' : placeOf(element)
      if (kept !== undefined) sessionStorage.setItem(prefix + place, JSON.stringify(kept))
    }
    const stopOpening = () => {
      if (!isOpening) return
      isOpening = false
      keep()
    }
    settle()
    const watcher = new ResizeObserver(settle)
    watcher.observe(element)
    watcher.observe(content)
    const stop = window.setTimeout(stopOpening, drawingTakes)
    for (const each of handled) window.addEventListener(each, stopOpening, { passive: true, capture: true })
    element.addEventListener('scroll', keep, { passive: true })
    release.current = stopOpening
    return () => {
      window.clearTimeout(stop)
      watcher.disconnect()
      for (const each of handled) window.removeEventListener(each, stopOpening, { capture: true })
      element.removeEventListener('scroll', keep)
    }
  }, [place, isReady])
  return {
    /** Follows the end from now on, as after a sent reply. */
    toEnd: useCallback(() => {
      release.current()
      held.current = 'end'
    }, []),
    /** Keeps the page still while what the person pressed opens or folds, at the end of the thread too. */
    stay: useCallback(() => {
      release.current()
      if (ref.current !== null) held.current = placeOf(ref.current)
    }, []),
  }
}

/** The posts whose replies the person pressed open, kept through a refresh and gone once they leave the thread. */
const openedKey = (thread: string) => `cmod-web-ui:opened:${thread}`

export const keptOpened = (thread: string): ReadonlySet<string> => new Set(z.array(z.string()).parse(JSON.parse(sessionStorage.getItem(openedKey(thread)) ?? '[]')))

export const keepOpened = (thread: string, opened: ReadonlySet<string>): void => sessionStorage.setItem(openedKey(thread), JSON.stringify([...opened]))

/** Forgets where a person stood in a thread, and what they opened there. */
export function forgetThread(thread: string): void {
  forgetPlaces(thread)
  sessionStorage.removeItem(openedKey(thread))
}

/** A thread that waits under a pane keeps its place, and any other one starts fresh. */
export const useLeaving = (thread: string): void =>
  useEffect(
    () => () => {
      if (!isWaiting(thread)) forgetThread(thread)
    },
    [thread],
  )
