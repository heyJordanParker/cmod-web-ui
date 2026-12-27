import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { z } from 'zod'
import { tellFault } from './faults.js'
import { isWaiting } from './panes.js'

/** Where a thread stands: at its end, or with a post this far under the top edge. */
const placeSchema = z.union([z.literal('end'), z.object({ post: z.string(), from: z.number() })])

type Place = z.infer<typeof placeSchema>

const prefix = 'cmod-web-ui:post:'

const nearEnd = 48

const drawingTakes = 5000

const handled = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/** How long a sent reply may take to stand at the end before the page reports where it stood instead. */
const followTakes = 2500

export function heldPlace(place: string): Place | undefined {
  const kept = sessionStorage.getItem(prefix + place)
  return kept === null ? undefined : placeSchema.safeParse(JSON.parse(kept)).data
}

function forgetPlaces(thread: string): void {
  for (const key of Object.keys(sessionStorage)) if (key.startsWith(`${prefix}${thread} `) || key.startsWith(foldsKey(`${thread} `))) sessionStorage.removeItem(key)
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
export function useHeldPost(ref: RefObject<HTMLElement | null>, place: string, { isReady, opensAt }: { readonly isReady: boolean; readonly opensAt: { readonly post: string } | null }) {
  const held = useRef<Place | undefined>(undefined)
  const release = useRef(() => {})
  /** What set the held place since the last sent reply, so a reply the page did not follow names why. */
  const trail = useRef<string[]>([])
  const note = (what: string) => void (trail.current = [...trail.current.slice(-11), `${Math.round(performance.now())} ${what} ${JSON.stringify(held.current)}`])
  useLayoutEffect(() => {
    const element = ref.current
    const content = element?.firstElementChild
    if (element == null || content == null || !isReady) return
    held.current = heldPlace(place)
    note('opened')
    let isOpening = true
    const open = (): Place | undefined => {
      if (opensAt === null) return 'end'
      const post = postIn(element, opensAt.post)
      if (post === null) return 'end'
      const { height } = post.getBoundingClientRect()
      return { post: opensAt.post, from: height > element.clientHeight ? 0 : (element.clientHeight - height) / 2 }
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
      if (!isOpening) {
        const was = held.current
        held.current = isAtEnd(element) ? 'end' : placeOf(element)
        if (was === 'end' && held.current !== 'end') note(`scrolled from the end, ${Math.round(element.scrollHeight - element.scrollTop - element.clientHeight)} px before it`)
      }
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
      trail.current = []
      note('sent')
      window.setTimeout(() => {
        const element = ref.current
        if (element === null || isAtEnd(element)) return
        tellFault('the end of a thread after a sent reply', new Error(`A sent reply left the thread ${Math.round(element.scrollHeight - element.scrollTop - element.clientHeight)} px before its end, at ${element.clientHeight} px high. ${trail.current.join('; ')}`))
      }, followTakes)
    }, []),
    /** Keeps the page still while what the person pressed opens or folds, at the end of the thread too. */
    stay: useCallback(() => {
      release.current()
      if (ref.current !== null) held.current = placeOf(ref.current)
      note('stayed')
    }, []),
  }
}

/** Where a tab keeps which replies are open at a place of a thread, so a refresh finds them. A link to another post starts anew, with the way down to it open. */
export const foldsKey = (place: string) => `cmod-web-ui:folds:${place}`

/** Forgets where a person stood in a thread, and what they opened there. */
export function forgetThread(thread: string): void {
  forgetPlaces(thread)
}

/** A thread that waits under a pane keeps its place, and any other one starts fresh. */
export const useLeaving = (thread: string): void =>
  useEffect(
    () => () => {
      if (!isWaiting(thread)) forgetThread(thread)
    },
    [thread],
  )
