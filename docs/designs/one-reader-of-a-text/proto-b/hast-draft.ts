// Spike of shape B: draft.ts's docOf, walking text.ts's hast instead of its own mdast reader.
import type { JSONContent } from '../../../../cli/node_modules/@tiptap/core/dist/index.js'
const L = '../../../../cli/src/'
const { treeOf, starInWord, calloutMark } = await import(L + 'app/lib/text.ts')
const { written, isLinkable } = await import(L + 'app/lib/draft.ts')
const { walk, fold } = await import(L + 'shared/walk.ts')

type H = { type: string; tagName?: string; value?: string; properties?: Record<string, any>; children?: H[]; position?: { start: { line: number; column: number; offset?: number }; end: { line: number; column: number; offset?: number } } }
type Mark = { type: string; attrs?: Record<string, unknown> }
type InlineOf = (line: string) => JSONContent[]

// B1: the star rule inside the reader, so every place stays the place in the text.
const own = '\u{E000}'
function read(text: string): H {
  const tree = structuredClone(treeOf(text.replace(starInWord, own))) as H
  walk<H>([tree], (n) => {
    if (n.value !== undefined) n.value = n.value.replaceAll(own, '*')
    if (n.properties?.['href'] !== undefined) n.properties['href'] = String(n.properties['href']).replaceAll(own, '*').replaceAll('%EE%80%80', '*')
    return n.children ?? []
  })
  return tree
}

const inlineTags = new Set(['a', 'code', 'del', 'em', 'strong', 'u', 'br', 'input', 'img', 'span', 'sup', 'sub', 'mark', 'kbd', 'ins', 'small', 'cite'])
const isBlock = (n: H) => n.type === 'element' && !inlineTags.has(n.tagName!)
const kids = (n: H) => (n.children ?? []).filter((c) => c.position !== undefined || c.type === 'element' || (c.type === 'text' && c.value !== '\n'))
const isEl = (n: H, ...tags: string[]) => n.type === 'element' && tags.includes(n.tagName!)
const signs: Record<string, readonly [string, string]> = { underline: ['<u>', '</u>'], bold: ['**', '**'], italic: ['*', '*'], strike: ['~~', '~~'], code: ['`', '`'] }
const styleOf = (n: H, raw: string): string | undefined => {
  if (isEl(n, 'u') && raw.length > 7 && raw.startsWith('<u>') && raw.endsWith('</u>')) return 'underline'
  if (isEl(n, 'strong') && raw.startsWith('**')) return 'bold'
  if (isEl(n, 'em') && raw.startsWith('*')) return 'italic'
  if (isEl(n, 'del') && raw.startsWith('~~')) return 'strike'
  return isEl(n, 'code') && /^`[^`\n]+`$/.test(raw) ? 'code' : undefined
}
const href = (n: H) => String(n.properties?.['href'] ?? '')
const isNamedLink = (n: H, raw: string) => isEl(n, 'a') && raw.startsWith('[') && raw.endsWith(`](${href(n)})`) && isLinkable(href(n)) && kids(n).length > 0
const paragraph = (content: JSONContent[]): JSONContent => ({ type: 'paragraph', ...(content.length > 0 && { content }) })
const takesNextLine = new Set(['bulletList', 'orderedList', 'blockquote', 'quote'])
const said = (text: string) => text.split('\n').map((line) => line.trim().replace(/^((?:> ?)*)(?:[-+*]|\d+[.)])(?:\s+|$)/, '$1- ').trimEnd()).filter((line) => line.replaceAll('>', '').trim() !== '').join('\n')
const ownLines = (n: H, lines: readonly string[]) => {
  const { start, end } = n.position!
  const indent = new RegExp(`^ {0,${start.column - 1}}`)
  return lines.slice(start.line - 1, end.line).map((line, i) => (i === 0 ? line.slice(start.column - 1) : line.replace(indent, '')))
}
const drawable = new Set(['p', 'u', 'strong', 'em', 'del', 'code', 'ul', 'ol', 'li', 'pre', 'br', 'input'])
const isEditable = (quote: H, text: string) => {
  let ok = kids(quote).length > 0
  walk<H>(kids(quote), (n) => {
    if (n.type === 'element') ok &&= drawable.has(n.tagName!) || (isEl(n, 'a') && n.position !== undefined && (() => { const raw = text.slice(n.position!.start.offset, n.position!.end.offset); return raw === href(n) || isNamedLink(n, raw) })())
    return kids(n)
  })
  return ok
}

type Passage = { text: string; lines: string[]; tree: H; quotes: { quote: H; inside: string }[] }
function passageOf(text: string): Passage {
  const lines = text.split('\n')
  const tree = read(text)
  const quotes: Passage['quotes'] = []
  walk<H>([tree], (n) => {
    if (!isEl(n, 'blockquote')) return n.type === 'root' || isEl(n, 'ul', 'ol', 'li') ? kids(n) : []
    if (n.position === undefined) return []
    const inside = ownLines(n, lines).map((line) => line.replace(/^ {0,3}> ?/, '')).join('\n')
    if (inside.length < text.length && !calloutMark.test(inside) && isEditable(n, text)) quotes.push({ quote: n, inside })
    return []
  })
  return { text, lines, tree, quotes }
}

/** Inline children of a block, as lines. `from`/`to` are the offsets the block's words stand between. */
function linesOf(inline: H[], from: number, to: number, { text }: Passage, inlineOf: InlineOf, indentCol: number | undefined): JSONContent[] {
  const drawn: JSONContent[][] = [[]]
  const indent = indentCol === undefined ? undefined : new RegExp(`\\n {0,${indentCol}}`, 'g')
  const marks: Mark[] = []
  let at = from
  const sayTo = (end: number) => {
    const raw = text.slice(at, end)
    for (const [i, line] of (indent === undefined ? raw : raw.replace(indent, '\n')).split('\n').entries()) {
      if (i > 0) drawn.push([])
      if (line !== '') drawn.at(-1)!.push(...inlineOf(line).map((part) => (marks.length === 0 ? part : { ...part, marks: [...marks, ...((part.marks as Mark[]) ?? [])] })))
    }
    at = end
  }
  const endOf = new Map<H, { words: number; whole: number }>()
  walk<H>(inline, (child) => {
    if (child.type !== 'element' || child.position === undefined || child.position.start.offset! < at) return []
    const [first, last] = [child.position.start.offset!, child.position.end.offset!]
    const raw = text.slice(first, last)
    const isLink = isNamedLink(child, raw) && inlineOf(raw).every((p) => p.type === 'text' && p.marks === undefined)
    const style = isLink ? undefined : styleOf(child, raw)
    if (!isLink && (style === undefined || marks.some(({ type }) => type === style))) return []
    sayTo(first)
    if (style === 'code') { drawn.at(-1)!.push({ type: 'text', text: text.slice(first + 1, last - 1), marks: [...marks, { type: 'code' }] }); at = last; return [] }
    const size = style === undefined ? 1 : signs[style]![0].length
    endOf.set(child, { words: last - (isLink ? href(child).length + 3 : signs[style!]![1].length), whole: last })
    marks.push(isLink ? { type: 'link', attrs: { href: href(child) } } : { type: style! })
    at = first + size
    return kids(child)
  }, (child) => { const e = endOf.get(child); if (e === undefined) return; sayTo(e.words); marks.pop(); at = e.whole })
  sayTo(to)
  return drawn.map(paragraph)
}

function drawnPassage(passage: Passage, insides: readonly (readonly JSONContent[])[], inlineOf: InlineOf): JSONContent[] {
  const { lines, tree, text } = passage
  const insideOf = new Map(passage.quotes.map(({ quote }, i) => [quote, insides[i]!]))
  const plain = (each: readonly string[]) => each.map((line) => paragraph(inlineOf(line)))
  const top = new Set(kids(tree))
  const lineStart = (line: number) => lines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0)
  const blockOf = (n: H, inside: readonly (readonly JSONContent[])[]): readonly JSONContent[] => {
    if (n.type !== 'element' || n.position === undefined) return []
    const isTop = top.has(n)
    const [from, to] = [n.position.start.line - 1, n.position.end.line]
    const asWritten = () => plain(isTop ? lines.slice(from, to) : ownLines(n, lines))
    const { start, end } = n.position
    if (isEl(n, 'p')) return isTop ? linesOf(kids(n), lineStart(start.line), lineStart(end.line) + lines[end.line - 1]!.length, passage, inlineOf, undefined) : linesOf(kids(n), start.offset!, end.offset!, passage, inlineOf, start.column - 1)
    const level = /^h([1-6])$/.exec(n.tagName!)?.[1]
    if (level !== undefined) {
      const sign = /^#{1,6} /.exec(lines[from]!)?.[0]
      return isTop && sign !== undefined ? [{ ...linesOf(kids(n), lineStart(start.line) + sign.length, lineStart(end.line) + lines[end.line - 1]!.length, passage, inlineOf, undefined)[0]!, type: 'heading', attrs: { level: Number(level) } }] : asWritten()
    }
    if (isEl(n, 'pre')) {
      const raw = lines.slice(from, to)
      const isFenced = raw.length > 1 && raw[0]!.trimStart().startsWith('```') && /^```+$/.test(raw.at(-1)!.trim())
      const value = String(kids(n)[0]?.children?.[0]?.value ?? '').replace(/\n$/, '')
      return isFenced ? [{ type: 'codeBlock', attrs: { language: raw[0]!.trimStart().replace(/^`+/, '').trim() || null }, ...(value !== '' && { content: [{ type: 'text', text: value }] }) }] : asWritten()
    }
    if (isEl(n, 'li')) {
      const content = inside.flat()
      const box: JSONContent[] = kids(n).some((c) => isEl(c, 'input')) ? [{ type: 'text', text: kids(n).find((c) => isEl(c, 'input'))!.properties!['checked'] ? '[x] ' : '[ ] ' }] : []
      // A tight item holds its words with no <p>: its first line is rebuilt from the words up to its first block.
      const inline = kids(n).filter((c) => !isBlock(c) && !isEl(c, 'input'))
      // remark-breaks takes the places off the words it splits, so the item's words are taken from its own lines.
      const blockKid = kids(n).find((c) => isBlock(c) && c.position !== undefined)
      const sign = /^(?:[-+*]|\d+[.)])[ \t]*(?:\[[ xX]\][ \t]+)?/.exec(text.slice(start.offset!))?.[0] ?? ''
      const wordsTo = blockKid === undefined ? end.offset! : text.slice(0, blockKid.position!.start.offset!).replace(/\s*$/, '').length
      const own = inline.length === 0 || wordsTo <= start.offset! + sign.length ? [] : linesOf(inline, start.offset! + sign.length, wordsTo, passage, inlineOf, start.column - 1 + sign.replace(/\[[ xX]\][ \t]+$/, '').length)
      const all = [...own, ...content]
      const first = all[0]
      if (first?.type !== 'paragraph') return [{ type: 'listItem', content: [paragraph(box), ...all] }]
      return [{ type: 'listItem', content: [paragraph([...box, ...(first.content ?? [])]), ...all.slice(1)] }]
    }
    if (!isEl(n, 'ul', 'ol', 'blockquote')) return asWritten()
    const ownQuote = isEl(n, 'blockquote') ? insideOf.get(n) : undefined
    if (isEl(n, 'blockquote') && ownQuote === undefined) return [{ type: 'quote', attrs: { written: ownLines(n, lines).join('\n') } }]
    const block: JSONContent = isEl(n, 'ul', 'ol') ? { type: isEl(n, 'ol') ? 'orderedList' : 'bulletList', ...(isEl(n, 'ol') && { attrs: { start: n.properties?.['start'] ?? 1 } }), content: inside.flat() } : { type: 'blockquote', content: [...ownQuote!] }
    return !isTop || said(written([block])) === said(lines.slice(from, to).join('\n')) ? [block] : asWritten()
  }
  const blocks: JSONContent[] = []
  let at = 0
  const blank = (to: number, isBeforeWords: boolean) => {
    const isHidden = to > at && isBeforeWords && takesNextLine.has(blocks.at(-1)?.type ?? '')
    blocks.push(...plain(lines.slice(at + Number(isHidden), to)))
  }
  void text
  for (const n of kids(tree)) {
    if (n.position === undefined) continue
    const [from, to] = [n.position.start.line - 1, n.position.end.line]
    if (from < at) continue
    const drawn = fold<H, readonly JSONContent[]>(n, (each) => (isEl(each, 'ul', 'ol') ? kids(each) : isEl(each, 'li') ? kids(each).filter(isBlock) : []), blockOf)
    blank(from, drawn[0]?.type === 'paragraph')
    blocks.push(...drawn)
    at = to
  }
  blank(lines.length, lines.length - at > 1)
  return blocks
}

const asText: InlineOf = (line) => (line === '' ? [] : [{ type: 'text', text: line }])
export function docOf(text: string, inlineOf: InlineOf): JSONContent {
  const whole = passageOf(text)
  const content = fold<Passage, JSONContent[]>(whole, ({ quotes }) => quotes.map(({ inside }) => passageOf(inside)), (p, insides) => drawnPassage(p, insides, p === whole ? inlineOf : asText))
  return { type: 'doc', content: content.at(-1)?.type === 'quote' ? [...content, { type: 'paragraph' }] : content }
}
