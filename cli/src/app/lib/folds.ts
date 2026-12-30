import { useState } from 'react'

/** Whether each thing a person folded or opened is open. What they never pressed is not in it. */
export type Folds = Readonly<Record<string, boolean>>

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** `isOpenFirst` is how what they never pressed stands. An older version kept only the ids that were pressed. */
function keptIn(store: Store | undefined, key: string, isOpenFirst: boolean): Folds {
  const kept = JSON.parse(store?.getItem(key) ?? '{}') as Folds | readonly string[]
  return Array.isArray(kept) ? Object.fromEntries((kept as readonly string[]).map((id) => [id, !isOpenFirst])) : (kept as Folds)
}

/**
 * What a person folded and opened in one place of the app, named by `key`. Everything that folds keeps it here.
 * With a store it is still so after a refresh. Another key starts anew.
 */
export function useFolds(key: string, { store, isOpenFirst = true }: { readonly store?: Store; readonly isOpenFirst?: boolean } = {}) {
  const [held, setHeld] = useState(() => ({ key, folds: keptIn(store, key, isOpenFirst) }))
  const now = held.key === key ? held : { key, folds: keptIn(store, key, isOpenFirst) }
  if (now !== held) setHeld(now)
  const { folds } = now
  return {
    folds,
    isOpen: (id: string) => folds[id] ?? isOpenFirst,
    turn: (ids: string | readonly string[], isOpen: boolean) => {
      const next = { ...folds, ...Object.fromEntries([ids].flat().map((id) => [id, isOpen])) }
      store?.setItem(key, JSON.stringify(next))
      setHeld({ key, folds: next })
    },
  }
}
