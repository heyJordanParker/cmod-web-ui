/** Every item a person picked in a menu, as `<kind>:<id>`, with the time its score falls to 1. A later time is a higher score. */
export type Picks = Readonly<Record<string, number>>

const halfLife = 10 * 24 * 3_600_000

const points = 100

/** An item's number after one more pick: 100 points on top of what is left, which halves every 10 days. Raycast's `getNewFrecency`. */
export const pickedAgain = (rank: number | undefined, now: number): number => now + halfLife * Math.log2((rank === undefined ? 0 : 2 ** ((rank - now) / halfLife)) + points)

/** Orders what matches equally well: picked before not picked, then most and latest, then as before. */
export const byPicks =
  <Each>(picks: Picks, keyOf: (each: Each) => string, otherwise: (a: Each, b: Each) => number) =>
  (a: Each, b: Each): number => {
    const [first, second] = [picks[keyOf(a)], picks[keyOf(b)]]
    if (first === second) return otherwise(a, b)
    return (second ?? -Infinity) - (first ?? -Infinity)
  }
