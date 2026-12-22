/** The replies of a thread on the page: from the first, up to but without the second. */
export type Drawn = { readonly from: number; readonly to: number }

const first = 12

const step = 12

const above = 3

/** What a thread opens on: its newest replies, or the ones around the reply it opens at. */
export const firstDrawn = (count: number, at: number | undefined): Drawn => {
  const from = Math.max(0, at === undefined ? count - first : at - above)
  return { from, to: Math.min(count, from + first) }
}

export const isWhole = ({ from, to }: Drawn, count: number): boolean => from === 0 && to >= count

/** The next replies to draw: the ones below first, since only the ones above move what is read. */
export const drawnNext = ({ from, to }: Drawn, count: number): Drawn => (to < count ? { from, to: Math.min(count, to + step) } : { from: Math.max(0, from - step), to })
