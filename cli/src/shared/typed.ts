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
  if (typed === '' && !isNamed(rest)) return { start, end: 0, query: '' }
  return { start, end: rest.length, query: lists(typed + rest) ? typed + rest : typed }
}

/** How much of the text after a name belongs to it: a letter deleted inside a tag leaves the end of its name there. */
export const endOfName = (label: string, after: string): number => {
  const [name, rest] = [label.toLowerCase(), after.slice(0, label.length).toLowerCase()]
  return rest.split('').findLastIndex((_, at) => name.endsWith(rest.slice(0, at + 1))) + 1
}
