export type Trigger = '@' | '/' | '#'

/** What each list opens after, besides the start of a line: what a typed name turns into a chip after. */
const opensAfter: Readonly<Record<Trigger, string>> = { '@': ' \u00a0([{"\'“‘', '/': ' \u00a0("', '#': ' \u00a0("' }

const restOfWord: Readonly<Record<Trigger, RegExp>> = { '@': /^[^\s,;:!?()[\]{}"'“”‘’@/]*/, '/': /^[\w:-]*/, '#': /^[\w-]*/ }

const endsName = /[,;:!?)\]}"'”’.]$/

/** Past this many letters after a trigger, a text with spaces is a sentence. */
const longestName = 200

export type Typed = { readonly start: number; readonly end: number; readonly query: string }

/**
 * The name being typed around the caret, as offsets from the caret, or undefined when there is none.
 * `lists` tells whether the list has a row for a query, and `isNamed` whether a name starts with it.
 */
export const typedAt = (before: string, after: string, trigger: Trigger, lists: (query: string) => boolean, isNamed: (query: string) => boolean): Typed | undefined => {
  const at = before.lastIndexOf(trigger)
  if (at === -1 || (at > 0 && !opensAfter[trigger].includes(before[at - 1]!))) return undefined
  const typed = before.slice(at + 1)
  if (endsName.test(typed) || (/\s/.test(typed) && (typed.length > longestName || !isNamed(typed)))) return undefined
  const word = restOfWord[trigger].exec(after)![0].split('')
  const rest = word.slice(0, word.findLastIndex((letter) => letter !== '.') + 1).join('')
  const start = at - before.length
  if (rest === '') return { start, end: 0, query: typed }
  const isName = typed === '' ? isNamed(rest) : lists(typed + rest)
  return isName ? { start, end: rest.length, query: typed + rest } : { start, end: 0, query: typed }
}

/**
 * How much of the text after the caret is the picked name itself: all that was left to type of it, or the next letters
 * of a name the caret stands inside. Any other text is the person's own, and a pick keeps it.
 */
export const restOfName = (label: string, typed: string, after: string): number => {
  const [name, before, behind] = [label.slice(1).toLowerCase(), typed.toLowerCase(), after.toLowerCase()]
  if (!name.startsWith(before)) return 0
  const left = name.slice(before.length)
  if (behind.startsWith(left) && !/^[\p{L}\p{N}_-]/u.test(behind.slice(left.length))) return left.length
  const word = restOfWord['@'].exec(behind)![0]
  return before !== '' && left.startsWith(word) ? word.length : 0
}
