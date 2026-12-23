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

/** The post a quote is of, and the agent who wrote it when the reply would not reach them. */
export type QuoteOf = { readonly post: string; readonly agent?: string | undefined }

/** A draft with a quote at its end and an empty line under it to write on. `from` closes the quote with its writer's tag, which the Board wakes them by, and a link to the post. */
export function withQuote(draft: string, quote: string, from?: QuoteOf): string {
  const before = linesIn(draft.trimEnd())
  const quoted = [...quote.trim().split('\n'), ...(from === undefined ? [] : ['', `${from.agent === undefined ? '' : `@[${from.agent}] `}#${from.post}`])].map((text) => ({ isQuoted: true, text }))
  const isEmpty = draft.trim() === ''
  return textFrom([...(isEmpty ? [] : [...before, { isQuoted: false, text: '' }]), ...quoted, { isQuoted: false, text: '' }])
}

/** Changes only what the writer says, never what they quote. */
export const outsideQuotes = (text: string, change: (part: string) => string): string =>
  text
    .split(/(^>.*$)/m)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('')
