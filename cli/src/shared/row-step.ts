/** Which way an arrow key goes in a list, or 0 for any other key. */
export const stepOf = ({ key }: { readonly key: string }): 1 | -1 | 0 => (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0)

/** The place an arrow key goes to in a list of `count` rows: the first one when none is picked, and at an end it stays, or starts over when the list `loops`. */
export const nextAt = (count: number, at: number, step: 1 | -1, loops = false): number => (at === -1 ? 0 : loops ? (at + step + count) % count : Math.min(Math.max(at + step, 0), count - 1))

/** The row an arrow key goes to, by its name. */
export const nextRow = (rows: readonly string[], current: string | undefined, step: 1 | -1): string | undefined => rows[nextAt(rows.length, current === undefined ? -1 : rows.indexOf(current), step)]
