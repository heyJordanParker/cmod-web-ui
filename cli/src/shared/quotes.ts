export type Line = { readonly isQuoted: boolean; readonly text: string }

const isFence = (line: string) => /^\s*(```|~~~)/.test(line)

/** The lines a message box draws. The blank line Markdown needs after a quote is left out, because the box draws where a quote ends. */
export function linesIn(text: string): Line[] {
  const lines: Line[] = []
  const written = text.split('\n')
  let isCode = false
  for (const [index, line] of written.entries()) {
    const isQuoted = !isCode && /^>/.test(line)
    if (!isQuoted && isFence(line)) isCode = !isCode
    const next = written[index + 1]
    if (line === '' && lines.at(-1)?.isQuoted === true && !isCode && written[index - 1] !== '' && next !== undefined && !/^>/.test(next)) continue
    lines.push({ isQuoted, text: isQuoted ? line.replace(/^> ?/, '') : line })
  }
  return lines
}

const endsQuote = (next: Line | undefined, after: Line | undefined) => next?.isQuoted === false && !(next.text === '' && after?.isQuoted === true)

/** What a message box sends: each quoted line opened by `>`, and a blank line after a quote, so the words under it are not part of it. */
export const textFrom = (lines: readonly Line[]): string =>
  lines.map(({ isQuoted, text }, index) => (isQuoted ? `> ${text}`.trimEnd() + (endsQuote(lines[index + 1], lines[index + 2]) ? '\n' : '') : text)).join('\n')

/** A draft with a quote at its end and an empty line under it to write on. */
export function withQuote(draft: string, quote: string): string {
  const said = draft.trimEnd()
  return textFrom([...(said === '' ? [] : [...linesIn(said), { isQuoted: false, text: '' }]), ...quote.split('\n').map((text) => ({ isQuoted: true, text })), { isQuoted: false, text: '' }])
}

/** Changes only what the writer says, never what they quote. */
export const outsideQuotes = (text: string, change: (part: string) => string): string =>
  text
    .split(/(^>.*$)/m)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('')

/** The message a quote with nothing but its source names. */
export const messageNamed = (quote: string): string | undefined => /^> <cite>[^<]*[@#](th_[a-z0-9-]+)<\/cite>$/.exec(quote.trim())?.[1]

/** The message a copied reference or a link of the app opens. A link that opens a file or a page over it is no message. */
export function messageLinked(text: string): string | undefined {
  const named = /^@(th_[a-z0-9]+(?:-[a-z0-9]+)?)$/.exec(text)?.[1]
  if (named !== undefined || !/^https?:\/\/\S+$/.test(text) || !URL.canParse(text)) return named
  const { searchParams } = new URL(text)
  if (['file', 'diff', 'artifact'].some((over) => searchParams.has(over))) return undefined
  const opened = searchParams.get('at') ?? searchParams.get('thread') ?? ''
  return /^th_[a-z0-9]+(-[a-z0-9]+)?$/.test(opened) ? opened : undefined
}
