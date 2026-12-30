/** The changes on their way over the server's answers, each answer known by its number. */

/** What a change does to the answers under a key. It gives the same object back when the answer already shows it. */
export type Draw = { readonly key: readonly unknown[]; readonly isExact?: boolean; /** The drawing is all the write changes, so an accepted one goes into the answer, and nothing is read again. */ readonly isWhole?: boolean; readonly draw: (data: any, key: readonly unknown[]) => unknown }

/** A change has no number until the server accepts it. */
export type Change = { readonly draws: readonly Draw[]; readonly number: number | undefined }

/** An answer this page holds, with the number it has reached. */
export type Held = { readonly key: readonly unknown[]; readonly data: unknown; readonly at: number }

export const matches = ({ key, isExact }: Draw, queryKey: readonly unknown[]): boolean => (isExact !== true || key.length === queryKey.length) && key.every((part, index) => part === queryKey[index])

const isAbove = ({ number }: Change, at: number): boolean => number === undefined || number > at

export const drawnBy = (change: Change, queryKey: readonly unknown[], data: unknown): unknown => change.draws.reduce((drawn, each) => (matches(each, queryKey) ? each.draw(drawn, queryKey) : drawn), data)

export const applyChanges = (changes: readonly Change[], queryKey: readonly unknown[], data: unknown, at: number): unknown => changes.reduce<unknown>((now, change) => (isAbove(change, at) ? drawnBy(change, queryKey, now) : now), data)

export const lacks = (change: Change, { key, data, at }: Held): boolean => data !== undefined && isAbove(change, at) && drawnBy(change, key, data) !== data

export const addChange = (changes: readonly Change[], change: Change): readonly Change[] => [...changes, change]

export function acceptChange(changes: readonly Change[], change: Change, number: number): { readonly changes: readonly Change[]; readonly accepted: Change } {
  const accepted = { ...change, number }
  return { changes: changes.map((each) => (each === change ? accepted : each)), accepted }
}

export const refuseChange = (changes: readonly Change[], change: Change): readonly Change[] => changes.filter((each) => each !== change)

/** The accepted changes that every one of these answers holds. */
export const settledChanges = (changes: readonly Change[], answers: readonly Held[]): readonly Change[] => changes.filter((change) => change.number !== undefined && !answers.some((answer) => lacks(change, answer)))
