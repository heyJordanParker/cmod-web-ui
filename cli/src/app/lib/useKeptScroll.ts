import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import { tabStore } from './storage.js'

const keyOf = (place: string) => `cmod-web-ui:scroll:${place}`

const nearEnd = 48

const drawingTakes = 5000

const handled = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

export const keptScroll = (place: string): string | null => tabStore.getItem(keyOf(place))

export function useKeptScroll(
  ref: RefObject<HTMLElement | null>,
  place: string,
  { isReady, isSaving = true, isLasting = false, endsAtBottom = true, start }: { readonly isReady: boolean; readonly isSaving?: boolean; readonly isLasting?: boolean; readonly endsAtBottom?: boolean; readonly start?: (element: HTMLElement) => void },
): void {
  useEffect(() => {
    if (!isLasting) return () => tabStore.removeItem(keyOf(place))
  }, [place, isLasting])
  useLayoutEffect(() => {
    const element = ref.current
    if (element === null || !isReady) return
    const saved = keptScroll(place)
    const settle = () => {
      if (saved === null) start?.(element)
      else element.scrollTop = saved === 'end' ? element.scrollHeight : Number(saved)
    }
    const keep = () => tabStore.setItem(keyOf(place), endsAtBottom && element.scrollHeight - element.scrollTop - element.clientHeight < nearEnd ? 'end' : String(element.scrollTop))
    settle()
    const watcher = new ResizeObserver(settle)
    for (const child of element.children) watcher.observe(child)
    const release = () => watcher.disconnect()
    const stop = window.setTimeout(release, drawingTakes)
    for (const each of handled) window.addEventListener(each, release, { passive: true })
    if (isSaving) element.addEventListener('scroll', keep, { passive: true })
    return () => {
      window.clearTimeout(stop)
      release()
      for (const each of handled) window.removeEventListener(each, release)
      element.removeEventListener('scroll', keep)
    }
  }, [place, isReady, isSaving])
}

export function useKeptNumber(name: string, initial: number): readonly [number, (value: number) => void] {
  const key = `cmod-web-ui:kept:${name}`
  const [value, setValue] = useState(() => Number(tabStore.getItem(key) ?? initial))
  useEffect(() => () => tabStore.removeItem(key), [key])
  return [value, (next) => (tabStore.setItem(key, String(next)), setValue(next))]
}
