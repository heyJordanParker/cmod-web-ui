export type Pace = 'under' | 'even' | 'over' | 'far over'

/** What a pace says, with the terminal's limits: even within 5%, and far over from 25%. */
export const paceOf = (ahead: number): Pace => (ahead > 0.25 ? 'far over' : ahead > 0.05 ? 'over' : ahead < -0.05 ? 'under' : 'even')

export const paceParts = (ahead: number) => ({ points: Math.round(Math.abs(ahead) * 100), words: ahead < 0 ? 'under pace' : 'over pace' })

export function paceText(ahead: number): string {
  const { points, words } = paceParts(ahead)
  return points === 0 ? 'on pace' : `${points}% ${words}`
}

/** How long until a time, in the terminal's words. */
export function until(at: string | undefined, now: string): string {
  if (at === undefined) return 'unknown'
  const minutes = Math.round((Date.parse(at) - Date.parse(now)) / 60_000)
  if (minutes <= 0) return 'now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ${minutes % 60}m`
  if (hours < 48) return `1d ${hours % 24}h`
  return `${Math.round(minutes / 1440)}d`
}

export const nearlyEmpty = 0.95

const clamped = (share: number) => Math.min(1, Math.max(0, share))

export function barParts(used: number, even: number | undefined) {
  const shown = clamped(used)
  if (even === undefined) return { fill: shown, over: 0, track: 0, isNearlyEmpty: used >= nearlyEmpty }
  const pace = clamped(even)
  return { fill: Math.min(shown, pace), over: Math.round(Math.max(0, shown - pace) * 1e9) / 1e9, track: pace, isNearlyEmpty: used >= nearlyEmpty }
}

const weekMs = 7 * 24 * 60 * 60 * 1000

/** How much of an account's week an even spend has used by now. */
export const evenOf = (resetsAt: string | undefined, now: string) => (resetsAt === undefined ? undefined : Math.min(1, Math.max(0, 1 - (Date.parse(resetsAt) - Date.parse(now)) / weekMs)))
