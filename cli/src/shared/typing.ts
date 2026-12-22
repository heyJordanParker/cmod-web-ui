export type Typist = { readonly actor: string; readonly name: string; readonly until: number }

export const typingLasts = 10_000

export const typistsAfter = (typists: readonly Typist[], { actor, name }: { readonly actor: string; readonly name: string | null }, now: number): Typist[] => {
  const others = typists.filter((each) => each.actor !== actor && each.until > now)
  return name === null ? others : [...others, { actor, name, until: now + typingLasts }].toSorted((a, b) => a.name.localeCompare(b.name))
}
