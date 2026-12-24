import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import type { Blockquote, List, ListItem, Nodes, Paragraph, PhrasingContent } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { placeOf } from '../../shared/attachments.js'
import { calloutMark } from './text.js'

type Mark = NonNullable<JSONContent['marks']>[number]
type InlineOf = (line: string) => JSONContent[]

const signs = { bold: '**', italic: '*', strike: '~~', code: '`' } as const
type Styled = keyof typeof signs
const styles = Object.keys(signs) as Styled[]

/** Markdown takes a line right under one of these into it, so a blank line stands between them. The box draws where one ends, and hides that line. */
const takesNextLine = new Set(['bulletList', 'orderedList', 'blockquote', 'quote'])

const wordsIn = (node: JSONContent): string => {
  const tag = node.marks?.find((mark) => mark.type === 'tag')?.attrs
  return node.type === 'attachment' ? placeOf({ id: String(node.attrs?.['id']), name: String(node.attrs?.['name']) }) : tag !== undefined && tag['label'] === node.text ? String(tag['written']) : (node.text ?? '')
}

function writtenLine(nodes: readonly JSONContent[]): string {
  const runs = nodes.map((node) => ({ text: wordsIn(node), marks: styles.filter((style) => node.marks?.some((mark) => mark.type === style)) }))
  let line = ''
  let open: Styled[] = []
  const closeTo = (kept: number) => {
    const space = /\s*$/.exec(line)![0]
    const signsOf = open.slice(kept).reverse().map((style) => signs[style]).join('')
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
    line += space + opened.map((mark) => signs[mark]).join('') + text.slice(space.length)
    open = [...open, ...opened]
  }
  closeTo(0)
  return line
}

const under = (text: string, first: string, rest: string) => text.split('\n').map((line, index) => (index === 0 ? first : line === '' ? '' : rest) + line).join('\n')

function writtenBlock(block: JSONContent): string {
  if (block.type === 'quote') return String(block.attrs?.['written'] ?? '')
  if (block.type === 'blockquote') return written(block.content).split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')
  if (block.type === 'codeBlock') {
    const code = block.content?.map(({ text }) => text).join('') ?? ''
    const fence = '`'.repeat(Math.max(3, ...[...code.matchAll(/^\s*(`{3,})/gm)].map(([, found]) => found!.length + 1)))
    return `${fence}${block.attrs?.['language'] ?? ''}\n${code}\n${fence}`
  }
  if (block.type === 'bulletList') return (block.content ?? []).map((item) => under(written(item.content), '- ', '  ')).join('\n')
  if (block.type === 'orderedList') {
    return (block.content ?? []).map((item, index) => `${Number(block.attrs?.['start'] ?? 1) + index}. `).map((sign, index) => under(written(block.content![index]!.content), sign, ' '.repeat(sign.length))).join('\n')
  }
  return writtenLine(block.content ?? [])
}

/** Blocks of a message box as the Markdown a message is sent as. */
export function written(blocks: readonly JSONContent[] = []): string {
  return blocks
    .map((block, index) => {
      const [next, after] = [blocks[index + 1], blocks[index + 2]]
      if (next === undefined) return writtenBlock(block)
      const isBlank = next.content === undefined && after !== undefined && after.type !== 'paragraph'
      return writtenBlock(block) + (takesNextLine.has(block.type ?? '') && next.type === 'paragraph' && !isBlank ? '\n\n' : '\n')
    })
    .join('')
}

/** The text a message box holds, each tag as the message says it. */
export const writtenIn = (doc: Node): string => written((doc.toJSON() as JSONContent).content)

const reader = unified().use(remarkParse).use(remarkGfm).freeze()

const styleOf = (node: PhrasingContent, raw: string): Styled | undefined => {
  if (node.type === 'strong' && raw.startsWith('**')) return 'bold'
  if (node.type === 'emphasis' && raw.startsWith('*')) return 'italic'
  if (node.type === 'delete' && raw.startsWith('~~')) return 'strike'
  return node.type === 'inlineCode' && /^`[^`\n]+`$/.test(raw) ? 'code' : undefined
}

const drawable = new Set(['text', 'strong', 'emphasis', 'delete', 'inlineCode', 'paragraph', 'list', 'listItem', 'code'])

/** Whether the box can draw all of a quote itself. A table, a picture, or a link in one is drawn as the post draws it, and not edited. */
const isEditable = (node: Nodes, text: string): boolean =>
  (drawable.has(node.type) || (node.type === 'link' && text.slice(node.position!.start.offset, node.position!.end.offset) === node.url)) && (!('children' in node) || node.children.every((child) => isEditable(child, text)))

/** What must be the same in a list or a quote once the box wrote it again: all but its bullets' shape and its blank lines. */
const said = (text: string) => text.split('\n').map((line) => line.trim().replace(/^((?:> ?)*)(?:[-+*]|\d+[.)])(?:\s+|$)/, '$1- ').trimEnd()).filter((line) => line.replaceAll('>', '').trim() !== '').join('\n')

function blocksOf(text: string, inlineOf: InlineOf): JSONContent[] {
  const lines = text.split('\n')
  const paragraph = (content: JSONContent[]): JSONContent => ({ type: 'paragraph', ...(content.length > 0 && { content }) })
  const plain = (from: number, to: number, indent = 0) => lines.slice(from, to).map((line) => paragraph(inlineOf(line.replace(new RegExp(`^ {0,${indent}}`), ''))))

  const linesOf = (node: Paragraph, isTop: boolean): JSONContent[] => {
    const { start, end } = node.position!
    const drawn: JSONContent[][] = [[]]
    const say = (raw: string, marks: readonly Mark[]) =>
      (isTop ? raw : raw.replace(new RegExp(`\\n {0,${start.column - 1}}`, 'g'), '\n')).split('\n').forEach((line, index) => {
        if (index > 0) drawn.push([])
        if (line !== '') drawn.at(-1)!.push(...inlineOf(line).map((part) => (marks.length === 0 ? part : { ...part, marks: [...marks, ...(part.marks ?? [])] })))
      })
    const visit = (children: readonly PhrasingContent[], from: number, to: number, marks: readonly Mark[]) => {
      let at = from
      for (const child of children) {
        const [first, last] = [child.position!.start.offset!, child.position!.end.offset!]
        const style = styleOf(child, text.slice(first, last))
        if (style === undefined) continue
        say(text.slice(at, first), marks)
        const size = signs[style].length
        if (style === 'code') drawn.at(-1)!.push({ type: 'text', text: text.slice(first + 1, last - 1), marks: [...marks, { type: 'code' }] })
        else visit('children' in child ? child.children : [], first + size, last - size, [...marks, { type: style }])
        at = last
      }
      say(text.slice(at, to), marks)
    }
    visit(node.children, isTop ? start.offset! - start.column + 1 : start.offset!, isTop ? end.offset! + lines[end.line - 1]!.length - end.column + 1 : end.offset!, [])
    return drawn.map(paragraph)
  }

  const itemOf = (item: ListItem): JSONContent => {
    const content = item.children.flatMap((child) => blockOf(child, false) ?? plain(child.position!.start.line - 1, child.position!.end.line, child.position!.start.column - 1))
    const first = content[0]
    if (typeof item.checked === 'boolean' && first?.type === 'paragraph') first.content = [{ type: 'text', text: item.checked ? '[x] ' : '[ ] ' }, ...(first.content ?? [])]
    return { type: 'listItem', content: first?.type === 'paragraph' ? content : [paragraph([]), ...content] }
  }

  const blockOf = (node: Nodes, isTop: boolean): JSONContent[] | undefined => {
    const [from, to] = [node.position!.start.line - 1, node.position!.end.line]
    if (node.type === 'paragraph') return linesOf(node, isTop)
    if (node.type === 'code') {
      const raw = lines.slice(from, to)
      const isFenced = raw.length > 1 && /^\s*```/.test(raw[0]!) && /^\s*```+\s*$/.test(raw.at(-1)!)
      return isFenced ? [{ type: 'codeBlock', attrs: { language: [node.lang, node.meta].filter(Boolean).join(' ') || null }, ...(node.value !== '' && { content: [{ type: 'text', text: node.value }] }) }] : undefined
    }
    if (node.type !== 'list' && node.type !== 'blockquote') return undefined
    const block = node.type === 'list' ? listOf(node) : quoteOf(node, lines.slice(from, to).join('\n'))
    return !isTop || block.type === 'quote' || said(written([block])) === said(lines.slice(from, to).join('\n')) ? [block] : undefined
  }

  const listOf = (node: List): JSONContent => ({ type: node.ordered === true ? 'orderedList' : 'bulletList', ...(node.ordered === true && { attrs: { start: node.start ?? 1 } }), content: node.children.map(itemOf) })

  const quoteOf = (node: Blockquote, raw: string): JSONContent => {
    const inside = raw.split('\n').map((line) => line.replace(/^ {0,3}> ?/, '')).join('\n')
    const isOwn = node.children.length > 0 && !calloutMark.test(inside) && node.children.every((child) => isEditable(child, text))
    return isOwn ? { type: 'blockquote', content: blocksOf(inside, (line) => [{ type: 'text', text: line }]) } : { type: 'quote', attrs: { written: raw } }
  }

  const blocks: JSONContent[] = []
  let at = 0
  const blank = (to: number, isBeforeWords: boolean) => {
    const isHidden = to > at && isBeforeWords && takesNextLine.has(blocks.at(-1)?.type ?? '')
    for (let line = at + Number(isHidden); line < to; line++) blocks.push(paragraph(inlineOf(lines[line]!)))
  }
  for (const node of reader.parse(text).children) {
    const [from, to] = [node.position!.start.line - 1, node.position!.end.line]
    if (from < at) continue
    const drawn = blockOf(node, true) ?? plain(from, to)
    blank(from, drawn[0]?.type === 'paragraph')
    blocks.push(...drawn)
    at = to
  }
  blank(lines.length, lines.length - at > 1)
  return blocks
}

/** What a message box draws for a text. What the box has no block for, such as a table, stays the lines it is written as. */
export function docOf(text: string, inlineOf: InlineOf): JSONContent {
  const content = blocksOf(text, inlineOf)
  return { type: 'doc', content: content.at(-1)?.type === 'quote' ? [...content, { type: 'paragraph' }] : content }
}
