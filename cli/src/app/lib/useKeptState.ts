import { useCallback, useState } from 'react'

const keyOf = (place: string) => `cmod-web-ui kept ${place}`

/** What this tab keeps through a refresh: what a person is in the middle of. */
export const keptIn = <Kept>(place: string): Kept | null => JSON.parse(sessionStorage.getItem(keyOf(place)) ?? 'null') as Kept | null

export function keepIn(place: string, value: unknown): void {
  if (value === null) sessionStorage.removeItem(keyOf(place))
  else sessionStorage.setItem(keyOf(place), JSON.stringify(value))
}

export function useKeptState<Kept>(place: string): readonly [Kept | null, (next: Kept | null) => void] {
  const [held, setHeld] = useState(() => ({ place, value: keptIn<Kept>(place) }))
  const set = useCallback((value: Kept | null) => (keepIn(place, value), setHeld({ place, value })), [place])
  return [held.place === place ? held.value : keptIn<Kept>(place), set]
}
