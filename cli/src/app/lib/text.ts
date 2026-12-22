export const withoutFrontMatter = (text: string) => (text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text)

export const titleOf = (text: string) => withoutFrontMatter(text).split('\n').find((line) => line.trim() !== '')?.replace(/^#+\s*/, '') ?? ''

/** A post's text in one line, without the marks of its Markdown. */
export const inOneLine = (text: string) => text.replace(/\[!\w+\]/g, '').replace(/#(?:proposal|question|options)\b/gi, '').replace(/[*`]|(?:^|\s)(?:>|#+)(?=\s)/g, ' ').replace(/\s+/g, ' ').trim()
