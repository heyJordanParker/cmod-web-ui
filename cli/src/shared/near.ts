export const wordsIn = (text: string): readonly string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** How many letters of a typed word may be wrong. */
const mostWrong = ({ length }: string) => (length >= 8 ? 2 : length >= 4 ? 1 : 0)

/** Whether a word starts as the typed one does, with a letter left out, added, changed, or swapped with the next. */
export function startsNear(word: string, typed: string): boolean {
  const most = mostWrong(typed)
  if (word.startsWith(typed)) return true
  if (most === 0 || word.length < typed.length - most) return false
  let before: readonly number[] = []
  let row: readonly number[] = Array.from({ length: typed.length + most + 1 }, (_, at) => at)
  for (const [index, letter] of typed.split('').entries()) {
    const next = [index + 1]
    for (const [at, over] of row.slice(1).entries()) {
      const change = Math.min(over + 1, next[at]! + 1, row[at]! + (word[at] === letter ? 0 : 1))
      const isSwapped = at > 0 && index > 0 && word[at] === typed[index - 1] && word[at - 1] === letter
      next.push(isSwapped ? Math.min(change, before[at - 1]! + 1) : change)
    }
    if (Math.min(...next) > most) return false
    before = row
    row = next
  }
  return Math.min(...row.slice(0, word.length + 1)) <= most
}

/** Parts of a typed word, one more than its typos can break, so a text near it holds one whole. It spares most texts the comparison. */
function partsOf(typed: string): readonly string[] {
  const count = Math.min(typed.length, 2 * mostWrong(typed) + 1)
  return Array.from({ length: count }, (_, at) => typed.slice(Math.floor((at * typed.length) / count), Math.floor(((at + 1) * typed.length) / count)))
}

/** The texts that hold each typed word, with a typo at most. */
export function near<Each>(rows: readonly Each[], textOf: (row: Each) => string, query: string): Each[] {
  const typed = wordsIn(query).map((word) => ({ word, parts: partsOf(word) }))
  if (typed.length === 0) return []
  return rows.filter((row) => {
    const text = textOf(row).toLowerCase()
    if (!typed.every(({ parts }) => parts.some((part) => text.includes(part)))) return false
    const words = wordsIn(text)
    return typed.every(({ word }) => words.some((each) => startsNear(each, word)))
  })
}
