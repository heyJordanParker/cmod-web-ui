import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import type { Blockquote, Heading, Link, Nodes, Paragraph, Parent, PhrasingContent, Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified, type Processor } from 'unified'
import { placeOf } from '../../shared/attachments.js'
import { fold, walk } from '../../shared/walk.js'
import { calloutMark, starInWord } from './text.js'

/** Words between `<u>` and `</u>`, which Markdown has no sign for. */
interface Underline extends Parent {
  type: 'underline'
  children: PhrasingContent[]
}
declare module 'mdast' {
  interface PhrasingContentMap {
    underline: Underline
  }
  interface RootContentMap {
    underline: Underline
  }
}

type Mark = NonNullable<JSONContent['marks']>[number]
type InlineOf = (line: string) => JSONContent[]

/** What opens and closes each style. Underline is written outermost, because `a**<u>b</u>**` is not bold in Markdown. */
const signs = { underline: ['<u>', '</u>'], bold: ['**', '**'], italic: ['*', '*'], strike: ['~~', '~~'], code: ['`', '`'] } as const
type Styled = keyof typeof signs
const styles = Object.keys(signs) as Styled[]

/** What opens and closes a run of words: a style's name, or a link's address behind `link:`. */
type Run = Styled | `link:${string}`
const opens = (run: Run) => (run.startsWith('link:') ? '[' : signs[run as Styled][0])
const closes = (run: Run) => (run.startsWith('link:') ? `](${run.slice(5)})` : signs[run as Styled][1])
const runsOf = (node: JSONContent): Run[] => {
  const link = node.marks?.find((mark) => mark.type === 'link')?.attrs?.['href']
  return [...styles.filter((style) => style !== 'code' && node.marks?.some((mark) => mark.type === style)), ...(link === undefined ? [] : [`link:${link}` as const]), ...(node.marks?.some((mark) => mark.type === 'code') ? ['code' as const] : [])]
}

/** An address a link can hold as it is written, with nothing in it that Markdown reads as its end. */
export const isLinkable = (address: string) => /^(https?:\/\/|mailto:)[^\s()<>]+$/.test(address)

/** The address a person typed as a link holds it. One typed without its start, such as `example.com/a`, gets it. */
export const linkableOf = (typed: string): string | undefined => {
  const address = typed.trim()
  return [address, `https://${address}`].find((each, at) => isLinkable(each) && (at === 0 || /^[^\s/:@.]+(?:\.[^\s/:@.]+)*\.[^\s/:@.]{2,}(?::\d+)?(?:[/?#]|$)/.test(address)))
}

/** Markdown takes a line right under one of these into it, so a blank line stands between them. The box draws where one ends, and hides that line. */
const takesNextLine = new Set(['bulletList', 'orderedList', 'blockquote', 'quote'])

/** Two quotes with no line between them are one. */
const isQuote = ({ type }: JSONContent) => type === 'blockquote' || type === 'quote'

const wordsIn = (node: JSONContent): string => {
  const tag = node.marks?.find((mark) => mark.type === 'tag')?.attrs
  return node.type === 'attachment' ? placeOf({ id: String(node.attrs?.['id']), name: String(node.attrs?.['name']) }) : tag !== undefined && tag['label'] === node.text ? String(tag['written']) : (node.text ?? '')
}

function writtenLine(nodes: readonly JSONContent[]): string {
  const runs = nodes.map((node) => ({ text: wordsIn(node), marks: runsOf(node) }))
  let line = ''
  let open: Run[] = []
  const closeTo = (kept: number) => {
    const space = line.slice(line.trimEnd().length)
    const signsOf = open.slice(kept).reverse().map(closes).join('')
    if (signsOf !== '') line = line.slice(0, line.length - space.length) + signsOf + space
    open = open.slice(0, kept)
  }
  for (const [index, { text, marks }] of runs.entries()) {
    const next = runs[index + 1]?.marks ?? []
    const wanted = text.trim() === '' ? marks.filter((mark) => open.includes(mark) && next.includes(mark)) : marks
    const kept = open.findIndex((mark) => !wanted.includes(mark))
    closeTo(kept === -1 ? open.length : kept)
    const opened = wanted.filter((mark) => !open.includes(mark)).sort((a, b) => Number(next.includes(b)) - Number(next.includes(a)))
    if (opened.includes('code')) opened.push(...opened.splice(opened.indexOf('code'), 1))
    const space = opened.length === 0 ? '' : /^\s*/.exec(text)![0]
    line += space + opened.map(opens).join('') + text.slice(space.length)
    open = [...open, ...opened]
  }
  closeTo(0)
  return line
}

const under = (text: string, first: string, rest: string) => text.split('\n').map((line, index) => (index === 0 ? first : line === '' ? '' : rest) + line).join('\n')

/** The texts of blocks that stand under each other, as the one text they are. */
const joined = (blocks: readonly JSONContent[], texts: readonly string[]): string =>
  blocks
    .map((block, index) => {
      const [next, after] = [blocks[index + 1], blocks[index + 2]]
      if (next === undefined) return texts[index]!
      const isBlank = next.content === undefined && after !== undefined && after.type !== 'paragraph'
      return texts[index]! + ((takesNextLine.has(block.type ?? '') && next.type === 'paragraph' && !isBlank) || (isQuote(block) && isQuote(next)) ? '\n\n' : '\n')
    })
    .join('')

const holdsBlocks = new Set(['doc', 'blockquote', 'bulletList', 'orderedList', 'listItem'])

const blocksIn = (block: JSONContent): readonly JSONContent[] => (holdsBlocks.has(block.type ?? '') ? (block.content ?? []) : [])

function writtenBlock(block: JSONContent, inside: readonly string[]): string {
  if (block.type === 'doc' || block.type === 'listItem') return joined(blocksIn(block), inside)
  if (block.type === 'quote') return String(block.attrs?.['written'] ?? '')
  if (block.type === 'blockquote') return joined(blocksIn(block), inside).split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')
  if (block.type === 'heading') return `${'#'.repeat(Number(block.attrs?.['level'] ?? 1))} ${writtenLine(block.content ?? [])}`
  if (block.type === 'codeBlock') {
    const code = block.content?.map(({ text }) => text).join('') ?? ''
    const fence = '`'.repeat(Math.max(3, ...code.split('\n').map((line) => (/^`{3,}/.exec(line.trimStart())?.[0].length ?? 0) + 1)))
    return `${fence}${block.attrs?.['language'] ?? ''}\n${code}\n${fence}`
  }
  if (block.type === 'bulletList') return inside.map((item) => under(item, '- ', '  ')).join('\n')
  if (block.type === 'orderedList') {
    return inside.map((item, index) => {
      const sign = `${Number(block.attrs?.['start'] ?? 1) + index}. `
      return under(item, sign, ' '.repeat(sign.length))
    }).join('\n')
  }
  return writtenLine(block.content ?? [])
}

/** Blocks of a message box as the Markdown a message is sent as. */
export const written = (blocks: readonly JSONContent[] = []): string => fold<JSONContent, string>({ type: 'doc', content: [...blocks] }, blocksIn, writtenBlock)

/** The text a message box holds, each tag as the message says it. */
export const writtenIn = (doc: Node): string => written((doc.toJSON() as JSONContent).content)

/** remark-gfm looks through the finished tree once more for addresses, and what it finds there has no place in the text. The box draws by places, so it reads without that look. */
function withPlaces(this: Processor): void {
  const data = this.data()
  data.fromMarkdownExtensions = (data.fromMarkdownExtensions ?? []).flat().map(({ transforms: _, ...extension }) => extension)
}

const reader = unified().use(remarkParse).use(remarkGfm).use(withPlaces).freeze()

const partsIn = (node: Nodes): readonly Nodes[] => ('children' in node ? node.children : [])

/** Stands for a star between two letters while Markdown reads the text. It is as long as the star, so every place in the text stays right. */
const ownStar = '\u{E000}'

/** Markdown reads `<u>` and `</u>` as two tags that stand beside the words between them. */
function withUnderlines(nodes: readonly PhrasingContent[]): PhrasingContent[] {
  const paired: PhrasingContent[] = []
  let closed = -1
  for (const [at, node] of nodes.entries()) {
    if (at <= closed) continue
    const end = node.type === 'html' && node.value === '<u>' ? nodes.findIndex((each, index) => index > at + 1 && each.type === 'html' && each.value === '</u>') : -1
    if (end === -1) paired.push(node)
    else {
      paired.push({ type: 'underline', children: nodes.slice(at + 1, end), position: { start: node.position!.start, end: nodes[end]!.position!.end } })
      closed = end
    }
  }
  return paired
}

/** A text as Markdown reads it, where a star between two letters styles nothing, as in a post. */
function treeOf(text: string): Root {
  const tree = reader.parse(text.replace(starInWord, ownStar))
  walk<Nodes>([tree], (node) => {
    if ('value' in node) node.value = node.value.replaceAll(ownStar, '*')
    if ('url' in node) node.url = node.url.replaceAll(ownStar, '*')
    if ('children' in node && node.children.some(({ type }) => type === 'html')) node.children = withUnderlines(node.children as PhrasingContent[])
    return partsIn(node)
  })
  return tree
}

const styleOf = (node: PhrasingContent, raw: string): Styled | undefined => {
  if (node.type === 'underline') return 'underline'
  if (node.type === 'strong' && raw.startsWith('**')) return 'bold'
  if (node.type === 'emphasis' && raw.startsWith('*')) return 'italic'
  if (node.type === 'delete' && raw.startsWith('~~')) return 'strike'
  return node.type === 'inlineCode' && /^`[^`\n]+`$/.test(raw) ? 'code' : undefined
}

/** Whether a link is written as its words and its address, and nothing else. */
const isNamedLink = (node: Link, raw: string) => raw.startsWith('[') && raw.endsWith(`](${node.url})`) && isLinkable(node.url) && node.children.length > 0

const drawable = new Set(['text', 'underline', 'strong', 'emphasis', 'delete', 'inlineCode', 'paragraph', 'list', 'listItem', 'code'])

const isOwnLink = (node: Link, raw: string) => raw === node.url || isNamedLink(node, raw)

const isDrawable = (node: Nodes, text: string): boolean => drawable.has(node.type) || (node.type === 'link' && isOwnLink(node, text.slice(node.position!.start.offset, node.position!.end.offset)))

/** Whether the box can draw all of a quote itself. A table or a picture in one is drawn as the post draws it, and not edited. */
const isEditable = (quote: Blockquote, text: string): boolean => {
  let isWhole = quote.children.length > 0
  walk<Nodes>(quote.children, (node) => {
    isWhole &&= isDrawable(node, text)
    return partsIn(node)
  })
  return isWhole
}

/** What must be the same in a list or a quote once the box wrote it again: all but its bullets' shape and its blank lines. */
const said = (text: string) => text.split('\n').map((line) => line.trim().replace(/^((?:> ?)*)(?:[-+*]|\d+[.)])(?:\s+|$)/, '$1- ').trimEnd()).filter((line) => line.replaceAll('>', '').trim() !== '').join('\n')

/** A quote the box draws itself, with the text inside it. That text is shorter than the one around it by its signs, so quotes in quotes end. */
type Quoted = { readonly quote: Blockquote; readonly inside: string }

/** A text and what Markdown reads in it. */
type Passage = { readonly text: string; readonly lines: readonly string[]; readonly tree: Root; readonly quotes: readonly Quoted[] }

/** The lines a block stands on, without what stands left of it, as the sign of the list it is in. */
const ownLines = (node: Nodes, lines: readonly string[]): readonly string[] => {
  const { start, end } = node.position!
  const indent = new RegExp(`^ {0,${start.column - 1}}`)
  return lines.slice(start.line - 1, end.line).map((line, index) => (index === 0 ? line.slice(start.column - 1) : line.replace(indent, '')))
}

function passageOf(text: string): Passage {
  const lines = text.split('\n')
  const tree = treeOf(text)
  const quotes: Quoted[] = []
  walk<Nodes>([tree], (node) => {
    if (node.type !== 'blockquote') return node.type === 'root' || node.type === 'list' || node.type === 'listItem' ? node.children : []
    const inside = ownLines(node, lines).map((line) => line.replace(/^ {0,3}> ?/, '')).join('\n')
    if (inside.length < text.length && !calloutMark.test(inside) && isEditable(node, text)) quotes.push({ quote: node, inside })
    return []
  })
  return { text, lines, tree, quotes }
}

const paragraph = (content: JSONContent[]): JSONContent => ({ type: 'paragraph', ...(content.length > 0 && { content }) })

/** The lines of a paragraph or a heading, each with its styles, links, and names. `isTop` says it stands in no list, and `sign` how long a heading's sign is. */
function linesOf(node: Paragraph | Heading, { text, lines }: Passage, inlineOf: InlineOf, isTop: boolean, sign = 0): JSONContent[] {
  const { start, end } = node.position!
  const drawn: JSONContent[][] = [[]]
  const indent = new RegExp(`\\n {0,${start.column - 1}}`, 'g')
  const marks: Mark[] = []
  let at = isTop ? start.offset! - start.column + 1 + sign : start.offset!
  const sayTo = (to: number) => {
    const raw = text.slice(at, to)
    for (const [index, line] of (isTop ? raw : raw.replace(indent, '\n')).split('\n').entries()) {
      if (index > 0) drawn.push([])
      if (line !== '') drawn.at(-1)!.push(...inlineOf(line).map((part) => (marks.length === 0 ? part : { ...part, marks: [...marks, ...(part.marks ?? [])] })))
    }
    at = to
  }
  const endOf = new Map<PhrasingContent, { readonly words: number; readonly whole: number }>()
  walk<PhrasingContent>(
    node.children,
    (child) => {
      const [first, last] = [child.position!.start.offset!, child.position!.end.offset!]
      const raw = text.slice(first, last)
      const isLink = child.type === 'link' && isNamedLink(child, raw) && inlineOf(raw).every((part) => part.type === 'text' && part.marks === undefined)
      const style = isLink ? undefined : styleOf(child, raw)
      if (!isLink && (style === undefined || marks.some(({ type }) => type === style))) return []
      sayTo(first)
      if (style === 'code') {
        drawn.at(-1)!.push({ type: 'text', text: text.slice(first + 1, last - 1), marks: [...marks, { type: 'code' }] })
        at = last
        return []
      }
      const size = style === undefined ? 1 : signs[style][0].length
      endOf.set(child, { words: last - (child.type === 'link' ? child.url.length + 3 : signs[style!][1].length), whole: last })
      marks.push(child.type === 'link' ? { type: 'link', attrs: { href: child.url } } : { type: style! })
      at = first + size
      return 'children' in child ? child.children : []
    },
    (child) => {
      const ends = endOf.get(child)
      if (ends === undefined) return
      sayTo(ends.words)
      marks.pop()
      at = ends.whole
    },
  )
  sayTo(isTop ? end.offset! + lines[end.line - 1]!.length - end.column + 1 : end.offset!)
  return drawn.map(paragraph)
}

/** The blocks of a passage. `insides` are those of its quotes, in their order. */
function drawnPassage(passage: Passage, insides: readonly (readonly JSONContent[])[], inlineOf: InlineOf): JSONContent[] {
  const { lines, tree } = passage
  const insideOf = new Map(passage.quotes.map(({ quote }, index) => [quote, insides[index]!]))
  const plain = (each: readonly string[]) => each.map((line) => paragraph(inlineOf(line)))
  const top = new Set<Nodes>(tree.children)

  const blockOf = (node: Nodes, inside: readonly (readonly JSONContent[])[]): readonly JSONContent[] => {
    const isTop = top.has(node)
    const [from, to] = [node.position!.start.line - 1, node.position!.end.line]
    const asWritten = () => plain(isTop ? lines.slice(from, to) : ownLines(node, lines))
    if (node.type === 'root') return []
    if (node.type === 'paragraph') return linesOf(node, passage, inlineOf, isTop)
    if (node.type === 'heading') {
      const sign = /^#{1,6} /.exec(lines[from]!)?.[0]
      return isTop && sign !== undefined ? [{ ...linesOf(node, passage, inlineOf, true, sign.length)[0]!, type: 'heading', attrs: { level: node.depth } }] : asWritten()
    }
    if (node.type === 'code') {
      const raw = lines.slice(from, to)
      const isFenced = raw.length > 1 && raw[0]!.trimStart().startsWith('```') && /^```+$/.test(raw.at(-1)!.trim())
      return isFenced ? [{ type: 'codeBlock', attrs: { language: [node.lang, node.meta].filter(Boolean).join(' ') || null }, ...(node.value !== '' && { content: [{ type: 'text', text: node.value }] }) }] : asWritten()
    }
    if (node.type === 'listItem') {
      const content = inside.flat()
      const first = content[0]
      if (first?.type !== 'paragraph') return [{ type: 'listItem', content: [paragraph([]), ...content] }]
      const box: JSONContent[] = typeof node.checked === 'boolean' ? [{ type: 'text', text: node.checked ? '[x] ' : '[ ] ' }] : []
      return [{ type: 'listItem', content: [paragraph([...box, ...(first.content ?? [])]), ...content.slice(1)] }]
    }
    if (node.type !== 'list' && node.type !== 'blockquote') return asWritten()
    const own = node.type === 'blockquote' ? insideOf.get(node) : undefined
    if (node.type === 'blockquote' && own === undefined) return [{ type: 'quote', attrs: { written: ownLines(node, lines).join('\n') } }]
    const block: JSONContent = node.type === 'list' ? { type: node.ordered === true ? 'orderedList' : 'bulletList', ...(node.ordered === true && { attrs: { start: node.start ?? 1 } }), content: inside.flat() } : { type: 'blockquote', content: [...own!] }
    return !isTop || said(written([block])) === said(lines.slice(from, to).join('\n')) ? [block] : asWritten()
  }

  const blocks: JSONContent[] = []
  let at = 0
  const blank = (to: number, isBeforeWords: boolean) => {
    const isHidden = to > at && isBeforeWords && takesNextLine.has(blocks.at(-1)?.type ?? '')
    blocks.push(...plain(lines.slice(at + Number(isHidden), to)))
  }
  for (const node of tree.children) {
    const [from, to] = [node.position!.start.line - 1, node.position!.end.line]
    if (from < at) continue
    const drawn = fold<Nodes, readonly JSONContent[]>(node, (each) => (each.type === 'list' || each.type === 'listItem' ? each.children : []), blockOf)
    blank(from, drawn[0]?.type === 'paragraph')
    blocks.push(...drawn)
    at = to
  }
  blank(lines.length, lines.length - at > 1)
  return blocks
}

const asText: InlineOf = (line) => (line === '' ? [] : [{ type: 'text', text: line }])

/** Reads a text and, once, each quote in it as a text of its own. A quote names nobody, so its words stay text. */
function blocksOf(text: string, inlineOf: InlineOf): JSONContent[] {
  const whole = passageOf(text)
  return fold<Passage, JSONContent[]>(whole, ({ quotes }) => quotes.map(({ inside }) => passageOf(inside)), (passage, insides) => drawnPassage(passage, insides, passage === whole ? inlineOf : asText))
}

/** What a message box draws for a text. What the box has no block for, such as a table, stays the lines it is written as. */
export function docOf(text: string, inlineOf: InlineOf): JSONContent {
  const content = blocksOf(text, inlineOf)
  return { type: 'doc', content: content.at(-1)?.type === 'quote' ? [...content, { type: 'paragraph' }] : content }
}
