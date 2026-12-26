import { timeLabel } from '@cmodjs/core/references.js'
import { create } from 'zustand'

const useClock = create(() => ({ minute: 0 }))
setInterval(() => useClock.setState(({ minute }) => ({ minute: minute + 1 })), 60_000)

/** Draws the caller again each minute, so a relative time on screen stays true. */
export const useMinute = () => useClock((state) => state.minute)

/** How long something has gone on, as "5m". */
export const lengthSince = (at: string, now = new Date()): string => timeLabel(at, { now }).replace(/ ago$/, '')
