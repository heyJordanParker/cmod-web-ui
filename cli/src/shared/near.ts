const wordsIn = (text: string): readonly string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** How many letters of a typed word may be wrong. */
const mostWrong = ({ length }: string) => (length >= 8 ? 2 : length >= 4 ? 1 : 0)

/** Whether a word starts as the typed one does, with a letter left out, added, changed, or swapped with the next. */
export function startsNear(word: string, typed: string): boolean {
  const most = mostWrong(typed)
  if (word.startsWith(typed)) return true
  if (most === 0 || word.length < typed.length - most) return false
  let before: number[] = []
  let row = Array.from({ length: typed.length + most + 1 }, (_, at) => at)
  for (let letter = 1; letter <= typed.length; letter++) {
    const next = [letter]
    for (let at = 1; at < row.length; at++) {
      const isSame = word[at - 1] === typed[letter - 1]
      next[at] = Math.min(row[at]! + 1, next[at - 1]! + 1, row[at - 1]! + (isSame ? 0 : 1))
      if (at > 1 && letter > 1 && word[at - 1] === typed[letter - 2] && word[at - 2] === typed[letter - 1]) next[at] = Math.min(next[at]!, before[at - 2]! + 1)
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
