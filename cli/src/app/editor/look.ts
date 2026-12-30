import { createStore } from 'zustand/vanilla'
import type { Look } from './types.js'

/** What is drawn around a box's text, told to React only when something in it changed. */
export function lookOf(isEmpty: boolean) {
  const look = createStore<Look>()(() => ({ isEmpty, isFocused: false, isLinking: false, list: null }))
  const show = (next: Partial<Look>) => {
    const now = look.getState()
    const isSame = (Object.keys(next) as (keyof Look)[]).every((key) => now[key] === next[key])
    if (!isSame) look.setState(next)
  }
  return { look, show }
}

export type Show = ReturnType<typeof lookOf>['show']
