/** The replies of a thread on the page: from the first, up to but without the second. */
export type Drawn = { readonly from: number; readonly to: number }

const first = 14

const step = 12

/** Replies above the one it opens at, enough to fill the screen, so the rest go in out of sight. */
const above = 6

/** What a thread opens on: its newest replies, or the ones around the reply it opens at. */
export const firstDrawn = (count: number, at: number | undefined): Drawn => {
  const newest = count - first
  const from = Math.max(0, at === undefined ? newest : Math.min(at - above, newest))
  return { from, to: Math.min(count, from + first) }
}

/** About how tall a line not drawn yet stands. The page keeps that room above what is read, so the browser holds the read post in place as the lines draw, also at the top of what is drawn. */
export const notDrawnHeight = 200

export const isWhole = ({ from, to }: Drawn, count: number): boolean => from === 0 && to >= count

/** The next replies to draw: the ones below first, since only the ones above move what is read. */
export const drawnNext = ({ from, to }: Drawn, count: number): Drawn => (to < count ? { from, to: Math.min(count, to + step) } : { from: Math.max(0, from - step), to })
