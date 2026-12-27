/** A message box a dragged file could go to, as it stands to the pointer. Only boxes a person can reach are candidates: none under a covered pane, and only those of an open window. */
export type DropCandidate = {
  readonly id: string
  /** The pointer is on it. */
  readonly isUnder: boolean
  /** It stands in the pane or column under the pointer. */
  readonly isInArea: boolean
  /** The cursor is in it. */
  readonly isFocused: boolean
  /** When the cursor was last in it, or 0. */
  readonly focusedAt: number
  readonly isInTopPane: boolean
  readonly isInMain: boolean
}

export type DropPick = { readonly box: string } | { readonly new: true } | { readonly nothing: true }

/** Of several boxes, the one written in last, else the last. */
const likeliest = (boxes: readonly DropCandidate[]): DropCandidate | undefined =>
  boxes.find((each) => each.isFocused) ?? boxes.reduce<DropCandidate | undefined>((best, each) => (each.focusedAt > 0 && each.focusedAt > (best?.focusedAt ?? 0) ? each : best), undefined) ?? boxes.at(-1)

/** Which box a dragged file goes to: the one under the pointer, else that of the area under it, else the one with the cursor, else the top pane's, else the main column's. With none, it starts a new message, except in a window, which takes nothing. */
export function pickBox(boxes: readonly DropCandidate[], isInWindow: boolean): DropPick {
  const picked =
    boxes.find((each) => each.isUnder) ??
    likeliest(boxes.filter((each) => each.isInArea)) ??
    boxes.find((each) => each.isFocused) ??
    likeliest(boxes.filter((each) => each.isInTopPane)) ??
    likeliest(boxes.filter((each) => each.isInMain))
  if (picked !== undefined) return { box: picked.id }
  return isInWindow ? { nothing: true } : { new: true }
}
