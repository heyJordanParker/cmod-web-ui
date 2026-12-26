import { create } from 'zustand'
import type { AskedPlaces } from '../../shared/places.js'

/** What the search pane holds on this device: the search, and how often it was asked for, which brings it on top. */
export type PaneSearch = AskedPlaces & { readonly isOpen: boolean; readonly isMore: boolean; readonly asks: number }

const key = 'cmod-web-ui:search-pane'

const closed: PaneSearch = { isOpen: false, text: '', isCase: false, isWord: false, isMore: false, within: '', without: '', asks: 0 }

export const usePane = create<PaneSearch>(() => ({ ...closed, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<PaneSearch>) }))

export function setPane(change: Partial<PaneSearch>): void {
  usePane.setState(change)
  localStorage.setItem(key, JSON.stringify(usePane.getState()))
}

export const paneField = 'search-pane-field'

/** Puts the cursor in the field, where it covers nothing with a keyboard. */
export function focusField(): void {
  if (matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => document.getElementById(paneField)?.focus())
}

/** Opens the pane with the words a person has selected, and puts the cursor in its field. */
export function openPane(): void {
  const selected = getSelection()?.toString().trim() ?? ''
  setPane({ isOpen: true, asks: usePane.getState().asks + 1, ...(selected !== '' && selected.length <= 200 && !selected.includes('\n') ? { text: selected } : {}) })
  requestAnimationFrame(() => {
    const field = document.getElementById(paneField) as HTMLInputElement | null
    field?.focus()
    field?.select()
  })
}
