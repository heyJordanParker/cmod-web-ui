export const nearlyEmpty = 0.95

const clamped = (share: number) => Math.min(1, Math.max(0, share))

export function barParts(used: number, even: number | undefined) {
  const shown = clamped(used)
  if (even === undefined) return { fill: shown, over: 0, track: 0, isNearlyEmpty: used >= nearlyEmpty }
  const pace = clamped(even)
  return { fill: Math.min(shown, pace), over: Math.round(Math.max(0, shown - pace) * 1e9) / 1e9, track: pace, isNearlyEmpty: used >= nearlyEmpty }
}
