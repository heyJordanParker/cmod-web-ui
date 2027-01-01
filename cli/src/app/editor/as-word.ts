import type { Fragment, Node } from '@tiptap/pm/model'
import { TextSelection, type Transaction } from '@tiptap/pm/state'

const isWordLetter = (text: string) => /[\p{L}\p{N}]/u.test(text)

/** Puts a chip, a tag or a file's pill, in the place of `from` to `to` as a word of its own: a space before it when a word touches it, one space after it, and the cursor after that space, as T3 Code and Slack place a pick. */
export function placeAsWord(tr: Transaction, from: number, to: number, chip: Node | Fragment | readonly Node[]): Transaction {
  const $from = tr.doc.resolve(from)
  const before = $from.parentOffset === 0 ? '' : tr.doc.textBetween(from - 1, from, '', '')
  tr.replaceWith(from, to, chip as Node | Fragment | Node[])
  const start = tr.mapping.map(from, -1)
  let end = tr.mapping.map(to)
  if (isWordLetter(before)) {
    tr.insertText(' ', start)
    end += 1
  }
  const $end = tr.doc.resolve(end)
  const after = $end.parentOffset === $end.parent.content.size ? '' : tr.doc.textBetween(end, end + 1, '', '')
  if (after !== ' ') tr.insertText(' ', end)
  return tr.setSelection(TextSelection.create(tr.doc, end + 1))
}
