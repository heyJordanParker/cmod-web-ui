export const withoutFrontMatter = (text: string) => (text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text)

export const titleOf = (text: string) => withoutFrontMatter(text).split('\n').find((line) => line.trim() !== '')?.replace(/^#+\s*/, '') ?? ''
