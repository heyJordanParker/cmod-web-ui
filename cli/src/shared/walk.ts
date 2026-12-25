type Step<Part> = { readonly part: Part; readonly isDone: boolean }

const nothing = (): void => undefined

/** Goes once through each part of a tree, and through a part before the parts in it. `enter` gives the parts to go into, and `leave` runs once those are done. */
export function walk<Part>(parts: readonly Part[], enter: (part: Part) => readonly Part[], leave: (part: Part) => void = nothing): void {
  const left: Step<Part>[] = parts.map((part) => ({ part, isDone: false })).reverse()
  while (left.length > 0) {
    const { part, isDone } = left.pop()!
    if (isDone) {
      leave(part)
      continue
    }
    left.push({ part, isDone: true })
    for (const inside of enter(part).toReversed()) left.push({ part: inside, isDone: false })
  }
}

/** What a tree comes to, worked out from the deepest parts up: each part from what the parts in it came to. */
export function fold<Part, Result>(tree: Part, partsIn: (part: Part) => readonly Part[], resultOf: (part: Part, inside: readonly Result[]) => Result): Result {
  const results: Result[][] = [[]]
  walk(
    [tree],
    (part) => {
      results.push([])
      return partsIn(part)
    },
    (part) => {
      const inside = results.pop()!
      results.at(-1)!.push(resultOf(part, inside))
    },
  )
  return results[0]![0]!
}
