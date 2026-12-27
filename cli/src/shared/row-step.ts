/** Which way an arrow key goes in a list, or 0 for any other key. */
export const stepOf = ({ key }: { readonly key: string }): 1 | -1 | 0 => (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0)

type Push = { readonly deltaX: number; readonly deltaY: number; readonly shiftKey: boolean; readonly ctrlKey: boolean }

/** Which way an arrow key goes in a row of pictures, or 0 for any other key. */
export const acrossOf = ({ key, metaKey, altKey, ctrlKey }: { readonly key: string; readonly metaKey: boolean; readonly altKey: boolean; readonly ctrlKey: boolean }): 1 | -1 | 0 => (metaKey || altKey || ctrlKey ? 0 : key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0)

/** Which way a wheel or a trackpad is pushed sideways, or 0. Shift turns a wheel that only goes up and down. With Ctrl it zooms. */
export const pushOf = ({ deltaX, deltaY, shiftKey, ctrlKey }: Push): 1 | -1 | 0 => {
  const [across, down] = shiftKey && deltaX === 0 ? [deltaY, 0] : [deltaX, deltaY]
  return ctrlKey || Math.abs(across) < 8 || Math.abs(across) <= Math.abs(down) ? 0 : across > 0 ? 1 : -1
}

/** The place an arrow key goes to in a list of `count` rows: the first one when none is picked, and at an end it stays, or starts over when the list `loops`. */
export const nextAt = (count: number, at: number, step: 1 | -1, loops = false): number => (at === -1 ? 0 : loops ? (at + step + count) % count : Math.min(Math.max(at + step, 0), count - 1))

/** The row an arrow key goes to, by its name. */
export const nextRow = (rows: readonly string[], current: string | undefined, step: 1 | -1): string | undefined => rows[nextAt(rows.length, current === undefined ? -1 : rows.indexOf(current), step)]
