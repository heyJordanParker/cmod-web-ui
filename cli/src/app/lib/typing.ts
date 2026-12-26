import { create } from 'zustand'
import { typistsAfter, typingLasts, type Typist } from '../../shared/typing.js'

const none: readonly Typist[] = []

const useTypists = create<{ readonly of: Readonly<Record<string, readonly Typist[]>> }>(() => ({ of: {} }))

export const typistsOf = (thread: string) => useTypists.getState().of[thread] ?? none

export function changeTyping({ thread, actor, name }: { readonly thread: string; readonly actor: string; readonly name: string | null }): void {
  const before = typistsOf(thread)
  if (name === null && !before.some((each) => each.actor === actor)) return
  const { [thread]: _, ...others } = useTypists.getState().of
  const after = typistsAfter(before, { actor, name }, Date.now())
  useTypists.setState({ of: after.length === 0 ? others : { ...others, [thread]: after } })
  if (name !== null) setTimeout(() => (typistsOf(thread).find((each) => each.actor === actor)?.until ?? Infinity) <= Date.now() && changeTyping({ thread, actor, name: null }), typingLasts)
}

export const useTyping = (thread: string): readonly Typist[] => useTypists((state) => state.of[thread] ?? none)
