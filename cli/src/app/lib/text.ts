import { labelDefinitions } from '../../shared/labels.js'

export const withoutFrontMatter = (text: string) => (text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text)

export const titleOf = (text: string) => withoutFrontMatter(text).split('\n').find((line) => line.trim() !== '')?.replace(/^#+\s*/, '') ?? ''

const labelTag = new RegExp(`#(?:${Object.keys(labelDefinitions).join('|')})\\b`, 'gi')

/** A post's text in one line, without the marks of its Markdown. A star inside a word is the writer's own. */
export const inOneLine = (text: string) => text.replace(/<\/?(?:mark|kbd|ins|del|small|details|summary|header|cite|progress|icon)\b[^>]*>/g, ' ').replace(/\[!\w+\]/g, '').replace(labelTag, '').replace(/\*{2,}|(?<!\w)\*|\*(?!\w)|`/g, '').replace(/(?:^|\s)(?:>|#+)(?=\s)/g, ' ').replace(/\s+/g, ' ').trim()

const isQuote = (line: string) => /^\s*>(?!\s*\[!)/.test(line)

/** What the writer of a post says in it, in one line: without the words they quote and without code, unless it holds nothing else. */
export function saidIn(text: string): string {
  const prose = text.replace(/^\s*(`{3,}|~{3,}).*\n[\s\S]*?(?:\n\s*\1.*$|$(?![\s\S]))/gm, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  const own = inOneLine(prose.split('\n').filter((line) => !isQuote(line)).join(' '))
  return own === '' ? inOneLine(text) : own
}
