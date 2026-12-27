import { timeLabel } from '@cmodjs/core/references.js'
import type { Element, Nodes, Root } from 'hast'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified, type PluggableList } from 'unified'
import { artifactIn } from '../../shared/artifacts.js'
import { labelHref, linkHashtags } from '../../shared/labels.js'
import { linkReferences, linkSkills, nameOf, outsideLinks, referencesIn, refOf, type FoundRef, type Mentionable, type Ref } from '../../shared/mentions.js'
import { fold, walk } from '../../shared/walk.js'
import { reads } from './reading.js'

export const withoutFrontMatter = (text: string) => (text.startsWith('---\n') ? text.slice(text.indexOf('\n---\n', 4) + 5) : text)

const schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'mark', 'kbd', 'ins', 'u', 'small', 'details', 'summary', 'header', 'cite', 'icon', 'button'],
  attributes: {
    ...defaultSchema.attributes,
    mark: ['className', 'class'],
    details: ['open'],
    header: ['style'],
    icon: ['name'],
    button: ['value', 'className', 'class'],
    input: ['type', 'checked', 'disabled'],
    code: [...(defaultSchema.attributes?.['code'] ?? []), 'dataMeta'],
  },
  protocols: { ...defaultSchema.protocols, href: [...(defaultSchema.protocols?.['href'] ?? []), 'attachment'], src: [...(defaultSchema.protocols?.['src'] ?? []), 'attachment', 'artifact'] },
}

type Hast = { readonly type: string; readonly tagName?: string; readonly data?: { readonly meta?: string }; readonly properties?: Record<string, unknown>; readonly children?: readonly Hast[] }

const keepMeta = () => (tree: Hast): void =>
  walk([tree], (node) => {
    if (node.tagName === 'code' && node.data?.meta != null && node.properties !== undefined) node.properties['dataMeta'] = node.data.meta
    return node.children ?? []
  })

const childrenOf = (node: Nodes): readonly Nodes[] => ('children' in node ? node.children : [])

const blocks = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'blockquote'])

/** Writes on each block the lines of the text it is drawn from. */
const keepLines = () => (tree: Root): void =>
  walk<Nodes>([tree], (node) => {
    if (node.type === 'element' && blocks.has(node.tagName) && node.position !== undefined) node.properties['dataLines'] = `${node.position.start.line}-${node.position.end.line}`
    return childrenOf(node)
  })

/** How every text in the app is read, drawn with its styling or as plain words. */
export const remarkPlugins: PluggableList = [remarkGfm, remarkBreaks]
export const rehypePlugins: PluggableList = [keepMeta, rehypeRaw, [rehypeSanitize, schema], keepLines]

export const calloutMark = /^\[!([a-z]+)\]([^\n]*)\n?/i

/** A star between two letters is the writer's own, so it styles nothing. */
export const starInWord = /(?<=[\p{L}\p{N}])\*(?=[\p{L}\p{N}])/gu

const noSkills: ReadonlyMap<string, unknown> = new Map()

/** A text as Markdown whose references, Skills, and hashtags are links. */
export const markdownOf = (text: string, references?: readonly FoundRef[], skills = noSkills): string =>
  outsideLinks(linkHashtags(linkSkills(linkReferences(text, references), skills)), (part) => part.replace(starInWord, '\\*'))

/** Markdown takes a line right under a quote into the quote, and its writer meant it as their own. */
export function withQuotesEnded(text: string): string {
  const lines = text.split('\n')
  let isCode = false
  return lines
    .flatMap((line, index) => {
      if (/^(?:```|~~~)/.test(line.trimStart())) isCode = !isCode
      return !isCode && line.startsWith('>') && /^[^>\s]/.test(lines[index + 1] ?? '') ? [line, ''] : [line]
    })
    .join('\n')
}

/** The line of the drawn text that a line of its file is on. */
export function lineDrawn(file: string, line: number): number {
  const shown = withoutFrontMatter(file)
  const before = file.slice(0, file.length - shown.length).split('\n').length - 1
  return withQuotesEnded(shown.split('\n').slice(0, line - before).join('\n')).split('\n').length
}

const reader = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype).freeze()

/** Reads the HTML tags in a text too, which takes most of the time and which most texts have none of. */
const htmlReader = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype, { allowDangerousHtml: true }).use(rehypePlugins).freeze()

const keptMost = 2000

const kept = new Map<string, Root>()

export function treeOf(markdown: string): Root {
  const known = kept.get(markdown)
  if (known !== undefined) return known
  const read = markdown.includes('<') ? htmlReader : reader
  const tree = reads<Root>(markdown, () => read.runSync(read.parse(markdown)) as Root, () => ({ type: 'root', children: [{ type: 'text', value: markdown }] }))
  if (kept.size >= keptMost) kept.delete(kept.keys().next().value ?? '')
  kept.set(markdown, tree)
  return tree
}

type Names = readonly Mentionable[]

/** Stands after a name, so a word typed right against it stays apart from it. */
const nameEnd = '\0'

const inLine = new Set(['a', 'code', 'del', 'em', 'icon', 'ins', 'kbd', 'mark', 'small', 'span', 'strong', 'sub', 'sup', 'u', 'cite'])

const withTimes = (label: string): string => label.replace(/[#@]time:([\d-]+T[\d:.]+Z)/g, (_, instant: string) => timeLabel(instant))

const oneLine = (words: string): string => words.replace(/\0(?=[\p{L}\p{N}])/gu, ' ').replaceAll(nameEnd, '').replace(/(^|\s)\[![a-z]+\]/gi, '$1').replace(/\s+/g, ' ').trim()

/** What stands before a hashtag that is a word of a sentence. A hashtag after anything else only labels the post, and a preview shows the label itself. */
const inSentence = /[\p{L}\p{N},;:(["'“‘-]$/u

const isWord = (before: Nodes | undefined): boolean => before?.type === 'text' && inSentence.test(before.value.slice(before.value.lastIndexOf('\n') + 1).trimEnd())

const hrefIn = (node: Nodes | undefined): string => (node?.type === 'element' && node.tagName === 'a' ? String(node.properties['href'] ?? '') : '')

/** The words of a tree. `isWhole` keeps what a preview leaves out: the words the writer quotes and code blocks. `nameIn` gives the name a reference shows. */
const wordsOf = (tree: Nodes, isWhole: boolean, nameIn: (ref: Ref) => string): string =>
  fold<Nodes, string>(tree, childrenOf, (node, parts) => {
    if (node.type === 'text') return node.value
    if (node.type !== 'element' && node.type !== 'root') return ''
    const inside = parts.map((part, index) => (hrefIn(node.children[index]).startsWith(labelHref) && !isWord(node.children[index - 1]) ? ' ' : part)).join('')
    if (node.type === 'root') return inside
    if (node.tagName === 'a') {
      const ref = refOf(hrefIn(node))
      return ref === undefined ? inside : nameIn(ref) + nameEnd
    }
    if (node.tagName === 'img') return isWhole && artifactIn(String(node.properties['src'] ?? '')) !== undefined ? ` ${String(node.properties['alt'] ?? '')} ` : ''
    if (!isWhole && (node.tagName === 'pre' || (node.tagName === 'blockquote' && !calloutMark.test(inside.trimStart())))) return ' '
    return inLine.has(node.tagName) ? inside : ` ${inside} `
  })

/** The name a reference shows. `labelIn` reads the label the Board gave it. */
const nameWith = (names: Names, labelIn: (label: string) => string) => ({ kind, id, label }: Ref): string => {
  if (kind === 'time') return timeLabel(id)
  if (kind === 'agent') return label ?? nameOf(id, names)
  if (kind === 'person') return label ?? id
  if (kind === 'channel') return id
  if (kind === 'project') return id.split('/').at(-1) ?? id
  return label === undefined ? id : labelIn(withTimes(label))
}

/** Only letters and the marks of a sentence, so there is nothing to read out of it. */
const isPlain = (text: string) => /^(?!\s*(?:-|\d+[.)])\s)[\p{L}\p{N} .,;:'’()?!/-]*$/u.test(text)

/** How a preview or a title names what a text refers to. A label is a title with references of its own, and those show their labels as they are. */
const namesWith = (names: Names) => nameWith(names, (label) => (isPlain(label) ? oneLine(label) : oneLine(wordsOf(treeOf(markdownOf(label)), true, nameWith(names, oneLine)))))

const linesOf = (text: string) => withoutFrontMatter(text).split('\n').filter((line) => line.trim() !== '')

const within = (text: string, references: readonly FoundRef[] | undefined, part: string) => (references === undefined ? undefined : referencesIn(text, references, part))

/** A text as plain words in one line, with none of the marks that style it. */
export const plainOf = (text: string, names: Names, references?: readonly FoundRef[]): string => {
  if (isPlain(text)) return oneLine(text)
  const shown = withoutFrontMatter(text)
  return oneLine(wordsOf(treeOf(markdownOf(shown, within(text, references, shown))), true, namesWith(names)))
}

/** Whom a title is sent to is no part of it. A thread, a post, a channel, or a project it opens with is. */
const receivers = /^(?:@(?:\[person(?:\+[^\]\s]+)?\]|(?!th_[0-9a-z]{12}|[0-9a-f]{8}-)[\w.-]+?(?=[\s&,]|$))\s*(?:(?:&|,|and\b)\s*(?=@))?)+/

/** The first line of a text that says something, as plain words, without the agents it is sent to. */
export function titleOf(text: string, names: Names, references?: readonly FoundRef[]): string {
  for (const line of linesOf(text)) {
    const title = plainOf(line.replace(receivers, ''), names, within(text, references, line.replace(receivers, '')))
    if (title !== '') return title
  }
  return ''
}

/** A whole post as plain words, its quotes and code too, without the agents it is sent to. */
export function wholeOf(text: string, names: Names, references?: readonly FoundRef[]): string {
  const shown = text.replace(receivers, '')
  return plainOf(shown, names, within(text, references, shown))
}

/** Longer than the two lines of a row on any screen. */
const enough = 250

/** How much of a post is read, up to the end of a paragraph, until it says enough. A row shows only its start. */
const parts = [500, 2000, 8000, 32_000, Infinity]

/** What the writer of a post says in it, as plain words: without the agents they send it to, the words they quote, and code, unless it holds nothing else. */
export function saidIn(text: string, names: Names, references?: readonly FoundRef[]): string {
  const shown = withoutFrontMatter(text).replace(receivers, '')
  for (const upTo of parts) {
    const end = upTo === Infinity ? -1 : shown.indexOf('\n\n', upTo)
    const part = end === -1 ? shown : shown.slice(0, end)
    const own = oneLine(wordsOf(treeOf(withQuotesEnded(markdownOf(part, within(text, references, part)))), false, namesWith(names)))
    if (own.length >= enough || (end === -1 && own !== '')) return own
    if (end === -1) break
  }
  return plainOf(text, names, references)
}

/** What a post says after its title. A post of one line says that line. */
export function saidAfterTitle(text: string, names: Names, references?: readonly FoundRef[]): string {
  const [title, ...rest] = linesOf(text)
  if (title === undefined || rest.length === 0) return saidIn(text, names, references)
  const body = text.slice(text.indexOf(title) + title.length)
  return saidIn(body, names, within(text, references, body))
}

/** The headings of a Markdown file, in the order they are drawn. */
export const headingsOf = (text: string): { readonly level: number; readonly title: string }[] => {
  const found: { level: number; title: string }[] = []
  walk<Nodes>([treeOf(markdownOf(text))], (node) => {
    if (node.type !== 'element' || !/^h[1-3]$/.test(node.tagName)) return childrenOf(node)
    found.push({ level: Number(node.tagName[1]), title: oneLine(wordsOf(node, true, namesWith([]))) })
    return []
  })
  return found
}

/** What a quote says, a part for each of its lines and for what stands on each side of three dots, and the post its cite names. */
export type Quoted = { readonly parts: readonly string[]; readonly named: string | undefined }

const refIn = (node: Nodes): Ref | undefined => (node.type === 'element' && node.tagName === 'a' ? refOf(String(node.properties['href'] ?? '')) : undefined)

/** What stands on each line of a text, without the names it links and the source a quote gives. */
function linesFrom(tree: Nodes): string[] {
  const lines: string[] = []
  let line = 0
  walk<Nodes>([tree], (node) => {
    if (node.position !== undefined) line = node.position.start.line - 1
    if (node.type !== 'text') return refIn(node) === undefined && !(node.type === 'element' && node.tagName === 'cite') ? childrenOf(node) : []
    for (const [index, part] of node.value.split('\n').entries()) lines[line + index] = (lines[line + index] ?? '') + part
    line += node.value.split('\n').length - 1
    return []
  })
  return Array.from(lines, (line) => line ?? '')
}

/** What each line of a text says, without its marks and the names it links. */
export const byLine = (text: string, references?: readonly FoundRef[]): readonly string[] => linesFrom(treeOf(markdownOf(text, references)))

/** Reads a quote out of the text it is drawn from. */
export function quotedIn(quote: Element): Quoted {
  let named: string | undefined
  walk<Nodes>([quote], (node) => {
    if (node.type !== 'element' || node.tagName !== 'cite') return childrenOf(node)
    walk<Nodes>([node], (inside) => {
      const ref = refIn(inside)
      if (ref?.kind === 'thread') named = ref.id
      return childrenOf(inside)
    })
    return []
  })
  return { parts: linesFrom(quote).flatMap((line) => line.split(/\.{3}|…/)).filter((part) => /[\p{L}\p{N}]/u.test(part)), named }
}
