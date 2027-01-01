import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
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
 * Opens a thread at its place, and follows its end while the person stands there. The browser's own scroll anchoring keeps the post they read in place, whatever is drawn, opened, or posted above and below it.
 * `opensAt` is the post a thread opens at, or null for its end. A refresh opens it where it stood.
 */
export function useThreadScroll(ref: RefObject<HTMLElement | null>, place: string, { isReady, opensAt }: { readonly isReady: boolean; readonly opensAt: { readonly post: string } | null }) {
  const isFollowing = useRef(false)
  /** Where the app itself last scrolled to, so only a scroll of the person's decides whether the thread follows its end. */
  const ownTop = useRef<number>(undefined)
  const toEnd = (element: HTMLElement) => {
    element.scrollTop = element.scrollHeight
    ownTop.current = element.scrollTop
  }
  useLayoutEffect(() => {
    const element = ref.current
    const content = element?.firstElementChild
    if (element == null || content == null || !isReady) return
    const start = placeIn(place) ?? (opensAt === null ? 'end' : { post: opensAt.post, from: undefined })
    const post = start === 'end' ? null : postIn(element, start.post)
    isFollowing.current = post === null
    if (post === null) toEnd(element)
    else {
      const { height } = post.getBoundingClientRect()
      const from = start !== 'end' && start.from !== undefined ? start.from : height > element.clientHeight ? 0 : (element.clientHeight - height) / 2
      element.scrollTop += topOf(element, post) - from
    }
    const follow = () => {
      if (isFollowing.current) toEnd(element)
    }
    const scrolled = () => {
      if (element.scrollTop !== ownTop.current) isFollowing.current = isAtEnd(element)
    }
    const keep = () => {
      const kept = isAtEnd(element) ? 'end' : placeOf(element)
      if (kept !== undefined) tabStore.setItem(prefix + place, JSON.stringify(kept))
    }
    const watcher = new ResizeObserver(follow)
    watcher.observe(element)
    watcher.observe(content)
    element.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('pagehide', keep)
    return () => {
      keep()
      watcher.disconnect()
      element.removeEventListener('scroll', scrolled)
      window.removeEventListener('pagehide', keep)
    }
  }, [place, isReady])
  return {
    /** Follows the end from now on, as after a sent reply. */
    toEnd: useCallback(() => {
      isFollowing.current = true
      if (ref.current !== null) toEnd(ref.current)
    }, []),
    /** Stops following the end, so what the person pressed opens or folds with the page still. */
    stay: useCallback(() => {
      isFollowing.current = false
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
