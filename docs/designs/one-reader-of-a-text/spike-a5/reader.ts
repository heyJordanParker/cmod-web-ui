/** Shape A's one Markdown reader, as text.ts would export it. */
import type { Html, Nodes, Parent, PhrasingContent, Root } from 'mdast'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified, type PluggableList, type Processor } from 'unified'
import { starInWord } from '/tmp/th_co2vzkn7ej66/app/cli/src/app/lib/text.js'
import { walk } from '/tmp/th_co2vzkn7ej66/app/cli/src/shared/walk.js'

const ownStar = '\u{E000}'
const partsIn = (node: Nodes): readonly Nodes[] => ('children' in node ? node.children : [])

/** A star between two letters is the writer's own. It stands in for one letter while Markdown reads, so every place stays right. */
function ownStars(this: Processor) {
  const parse = this.parser!
  this.parser = (doc, file) => parse(doc.replace(starInWord, ownStar), file)
  return (tree: Root) =>
    walk<Nodes>([tree], (node) => {
      for (const key of ['value', 'url', 'alt', 'title', 'lang', 'meta'] as const) if (typeof (node as Record<string, unknown>)[key] === 'string') (node as Record<string, string>)[key] = (node as Record<string, string>)[key]!.replaceAll(ownStar, '*')
      return partsIn(node)
    })
}

/** Words between <u> and </u>, as one node the post draws as u and the box as its underline. */
function underlines() {
  const isTag = (node: Nodes, tag: string) => node.type === 'html' && (node as Html).value === tag
  const paired = (nodes: PhrasingContent[]): PhrasingContent[] => {
    const out: PhrasingContent[] = []
    let closed = -1
    for (const [at, node] of nodes.entries()) {
      if (at <= closed) continue
      const end = isTag(node, '<u>') ? nodes.findIndex((each, index) => index > at + 1 && isTag(each, '</u>')) : -1
      if (end === -1) out.push(node)
      else {
        out.push({ type: 'underline', data: { hName: 'u' }, children: nodes.slice(at + 1, end), position: { start: node.position!.start, end: nodes[end]!.position!.end } } as never)
        closed = end
      }
    }
    return out
  }
  return (tree: Root) =>
    walk<Nodes>([tree], (node) => {
      if ('children' in node && node.children.some(({ type }) => type === 'html')) (node as Parent).children = paired(node.children as PhrasingContent[]) as never
      return partsIn(node)
    })
}

export const remarkPlugins: PluggableList = [ownStars, remarkGfm, remarkBreaks, underlines]
const reader = unified().use(remarkParse).use(remarkPlugins).freeze()
export const markdownTreeOf = (text: string): Root => reader.runSync(reader.parse(text)) as Root
