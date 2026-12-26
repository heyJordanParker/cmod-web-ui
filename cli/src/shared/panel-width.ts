/** What a panel at the right needs to know of its width. `beside` is what stays for the screen at its left. */
export type PanelSize = { readonly least: number; readonly beside: number; readonly usual: (room: number) => number }

export const threadSize: PanelSize = { least: 360, beside: 320, usual: (room) => Math.min(640, Math.round(room / 2)) }

/** The screen beside the search keeps the room a thread needs. */
export const searchSize: PanelSize = { least: 300, beside: 360, usual: () => 400 }

/** How wide a panel may be in a room this many pixels wide. */
export const panelBounds = ({ least, beside }: PanelSize, room: number) => ({ min: least, max: Math.max(least, Math.round(room - beside)) })

/** The panel's width: the saved one kept in bounds, or its usual one. */
export function panelWidth(size: PanelSize, saved: number | null, room: number): number {
  const { min, max } = panelBounds(size, room)
  return Math.max(min, Math.min(max, saved ?? size.usual(room)))
}

/** Whether a panel and the list beside it both fit. When not, the panel has the room alone. */
export const fitsBeside = ({ least, beside }: PanelSize, room: number): boolean => room >= least + beside
