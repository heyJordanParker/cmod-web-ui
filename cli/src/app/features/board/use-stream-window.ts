import { useEffect, useState } from 'react'
import { type Listed } from '../../lib/filters.js'

const page = 40

const firstScreen = 12

/** How many of a channel's newest threads are drawn: a screen at once, a page after it, and always down to the open one. */
export function useStreamWindow(stream: readonly Listed[], place: string, thread: string | undefined) {
  const [shownWindow, setWindow] = useState({ place: '', size: page })
  const openAt = thread === undefined ? -1 : stream.findIndex((each) => each.message.id === thread)
  const isSettled = shownWindow.place === place
  const size = Math.max(isSettled ? shownWindow.size : firstScreen, openAt === -1 ? 0 : stream.length - openAt)
  const visible = stream.slice(-size)
  const older = stream.length - visible.length
  useEffect(() => {
    if (isSettled) return
    let timer = 0
    const frame = requestAnimationFrame(() => (timer = window.setTimeout(() => setWindow({ place, size: page }))))
    return () => (cancelAnimationFrame(frame), window.clearTimeout(timer))
  }, [place, isSettled])
  return { visible, older, isSettled, step: Math.min(page, older), showOlder: () => setWindow({ place, size: size + page }) }
}
