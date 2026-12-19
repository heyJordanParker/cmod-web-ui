/** The thread panel never gets narrower than this. */
export const threadWidthMin = 360
/** The thread list keeps at least this much beside the panel. */
export const threadListMin = 320

/** How wide the thread panel may be on a board `boardWidth` pixels wide. */
export const threadWidthBounds = (boardWidth: number) => ({
  min: threadWidthMin,
  max: Math.max(threadWidthMin, Math.round(boardWidth - threadListMin)),
})

/** The panel's width: the saved one kept in bounds, or the old default of 640 or half the board. */
export const threadWidth = (saved: number | null, boardWidth: number) => {
  const { min, max } = threadWidthBounds(boardWidth)
  const wanted = saved ?? Math.min(640, Math.round(boardWidth / 2))
  return Math.max(min, Math.min(max, wanted))
}
