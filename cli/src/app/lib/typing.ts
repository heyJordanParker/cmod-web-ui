import { useSyncExternalStore } from 'react'
import { typistsAfter, typingLasts, type Typist } from '../../shared/typing.js'

const none: readonly Typist[] = []

const typing = new Map<string, readonly Typist[]>()

const watching = new Set<() => void>()

export function changeTyping({ thread, actor, name }: { readonly thread: string; readonly actor: string; readonly name: string | null }): void {
  const before = typing.get(thread) ?? none
  if (name === null && !before.some((each) => each.actor === actor)) return
  const after = typistsAfter(before, { actor, name }, Date.now())
  if (after.length === 0) typing.delete(thread)
  else typing.set(thread, after)
  for (const each of watching) each()
  if (name !== null) window.setTimeout(() => (typing.get(thread)?.find((each) => each.actor === actor)?.until ?? Infinity) <= Date.now() && changeTyping({ thread, actor, name: null }), typingLasts)
}

function watch(changed: () => void): () => void {
  watching.add(changed)
  return () => watching.delete(changed)
}

export const useTyping = (thread: string): readonly Typist[] => useSyncExternalStore(watch, () => typing.get(thread) ?? none)
