import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { linesIn, textFrom, type Line } from '../../shared/quotes.js'
import { writtenPlace } from '../components/pill.js'
import { tagOf } from './tag.js'

/** The text a message box holds, each tag as the message says it. */
export function writtenIn(doc: Node): string {
  const lines: Line[] = []
  doc.forEach((block) => {
    if (block.type.name === 'quote') return lines.push(...linesIn(String(block.attrs['written'])))
    let text = ''
    block.forEach((node) => (text += node.type.name === 'attachment' ? writtenPlace(node.attrs) : String(tagOf(node)?.attrs['written'] ?? node.text ?? '')))
    lines.push({ isQuoted: false, text })
  })
  return textFrom(lines)
}

/** What a message box draws: a paragraph for each line, and one block for the quoted lines that follow each other. */
export function docOf(text: string, inlineOf: (line: string) => JSONContent[]): JSONContent {
  const content: JSONContent[] = []
  let quoted: Line[] = []
  for (const line of [...linesIn(text), undefined]) {
    if (line?.isQuoted === true) {
      quoted.push(line)
      continue
    }
    if (quoted.length > 0) content.push({ type: 'quote', attrs: { written: textFrom(quoted) } })
    quoted = []
    if (line !== undefined) content.push({ type: 'paragraph', content: inlineOf(line.text) })
  }
  return { type: 'doc', content: content.at(-1)?.type === 'quote' ? [...content, { type: 'paragraph' }] : content }
}
