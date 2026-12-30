/** Whether a person wrote nothing over a message they forward. */
export const isBlank = (text: string) => text === '' || /^\n+> <cite>[^\n]*<\/cite>\n*$/.test(text)

type Change = { readonly from: number; readonly to: number; readonly text: string }

/** The one part of a text that another version of it changes. */
const changeIn = (before: string, after: string): Change => {
  const most = Math.min(before.length, after.length)
  const differs = (sign: number) => before.slice(0, most).split('').findIndex((_, at) => (sign === 1 ? before[at] !== after[at] : before.at(-1 - at) !== after.at(-1 - at)))
  const start = differs(1) === -1 ? most : differs(1)
  const end = Math.min(differs(-1) === -1 ? most : differs(-1), most - start)
  return { from: start, to: before.length - end, text: after.slice(start, after.length - end) }
}

/** A text with what two writers changed in it since. Where both changed one place, the words of both stay, each on a line of its own. */
export const withBoth = (base: string, one: string, other: string): string => {
  if (one === base || one === other) return other
  if (other === base) return one
  const [first, last] = [changeIn(base, one), changeIn(base, other)].sort((a, b) => a.from - b.from || a.to - b.to) as [Change, Change]
  const isApart = first.to <= last.from && first.from !== last.from
  if (isApart) return base.slice(0, first.from) + first.text + base.slice(first.to, last.from) + last.text + base.slice(last.to)
  const line = first.text === '' || last.text === '' || first.text.endsWith('\n') ? '' : '\n'
  return base.slice(0, first.from) + first.text + line + last.text + base.slice(Math.max(first.to, last.to))
}
