const least = 360

/** What stays for the screen beside the open pane. */
const beside = 320

/** How wide a pane may be in a room this many pixels wide. */
export const paneBounds = (room: number) => ({ min: least, max: Math.max(least, Math.round(room - beside)) })

/** The pane's width: the saved one kept in bounds, or half the room up to 640. */
export function paneWidth(saved: number | null, room: number): number {
  const { min, max } = paneBounds(room)
  return Math.max(min, Math.min(max, saved ?? Math.min(640, Math.round(room / 2))))
}
