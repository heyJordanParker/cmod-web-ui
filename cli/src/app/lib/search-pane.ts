import { useSyncExternalStore } from 'react'
import type { AskedPlaces } from '../../shared/places.js'

/** What the search pane holds on this device: the search, what is folded, and how often it was asked for, which brings it on top. */
export type PaneSearch = AskedPlaces & { readonly isOpen: boolean; readonly isMore: boolean; readonly folded: readonly ('files' | 'posts')[]; readonly asks: number }

const key = 'cmod-web-ui:search-pane'

const closed: PaneSearch = { isOpen: false, text: '', isCase: false, isWord: false, isMore: false, within: '', without: '', folded: [], asks: 0 }

let now: PaneSearch = { ...closed, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<PaneSearch>) }

const listeners = new Set<() => void>()

export function setPane(change: Partial<PaneSearch>): void {
  now = { ...now, ...change }
  localStorage.setItem(key, JSON.stringify(now))
  for (const listener of listeners) listener()
}

export const usePane = (): PaneSearch =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => now,
  )

export const paneField = 'search-pane-field'

/** Puts the cursor in the field, where it covers nothing with a keyboard. */
export function focusField(): void {
  if (matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => document.getElementById(paneField)?.focus())
}

/** Opens the pane with the words a person has selected, and puts the cursor in its field. */
export function openPane(): void {
  const selected = getSelection()?.toString().trim() ?? ''
  setPane({ isOpen: true, asks: now.asks + 1, ...(selected !== '' && selected.length <= 200 && !selected.includes('\n') ? { text: selected } : {}) })
  requestAnimationFrame(() => {
    const field = document.getElementById(paneField) as HTMLInputElement | null
    field?.focus()
    field?.select()
  })
}
