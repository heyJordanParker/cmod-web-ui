import { timeLabel } from '@cmodjs/core/references.js'
import { useSyncExternalStore } from 'react'

const drawn = new Set<() => void>()
let minute = 0
let timer: number | undefined

const follow = (draw: () => void) => {
  drawn.add(draw)
  timer ??= window.setInterval(() => {
    minute += 1
    for (const each of drawn) each()
  }, 60_000)
  return () => {
    drawn.delete(draw)
    if (drawn.size > 0) return
    window.clearInterval(timer)
    timer = undefined
  }
}

/** Draws the caller again each minute, so a relative time on screen stays true. */
export const useMinute = () => useSyncExternalStore(follow, () => minute)

/** How long something has gone on, as "5m". */
export const lengthSince = (at: string, now = new Date()): string => timeLabel(at, { now }).replace(/ ago$/, '')
