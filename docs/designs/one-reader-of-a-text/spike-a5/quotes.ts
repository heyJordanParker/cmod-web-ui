/** Spike A5: the quote rule read inside the one reader, with every place counted in the raw text. */
import { toHtml } from 'hast-util-to-html'
import type { Nodes, Root } from 'mdast'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified, type Processor } from 'unified'
import { rehypePlugins, withQuotesEnded } from '/tmp/th_co2vzkn7ej66/app/cli/src/app/lib/text.js'
import { walk } from '/tmp/th_co2vzkn7ej66/app/cli/src/shared/walk.js'
import { remarkPlugins } from './reader.ts'

/** The lines withQuotesEnded adds, by their line number in the text it returns. */
function addedLines(text: string): number[] {
  const lines = text.split('\n')
  let isCode = false
  const added: number[] = []
  for (const [index, line] of lines.entries()) {
    if (/^(?:```|~~~)/.test(line.trimStart())) isCode = !isCode
    if (!isCode && line.startsWith('>') && /^[^>\s]/.test(lines[index + 1] ?? '')) added.push(index + 2 + added.length)
  }
  return added
}

/** A line right under a quote is no part of it. The reader reads the text with a blank line there, and counts each place back in the raw text. */
function quotesEnded(this: Processor) {
  const parse = this.parser!
  let added: number[] = []
  this.parser = (doc, file) => {
    added = addedLines(doc)
    return parse(added.length === 0 ? doc : withQuotesEnded(doc), file)
  }
  const back = (point: { line: number; column: number; offset?: number }) => {
    const before = added.filter((line) => line < point.line).length
    point.line -= before
    if (point.offset !== undefined) point.offset -= before
  }
  return (tree: Root) => {
    if (added.length === 0) return
    walk<Nodes>([tree], (node) => {
      if (node.position) {
        back(node.position.start)
        back(node.position.end)
      }
      return 'children' in node ? node.children : []
    })
  }
}

const plugins = [quotesEnded, ...remarkPlugins]
const reader = unified().use(remarkParse).use(plugins).freeze()
const toPost = (p: unknown[]) => unified().use(remarkParse).use(p as never).use(remarkRehype, { allowDangerousHtml: true }).use(rehypePlugins).freeze()
const newPost = toPost(plugins)
const oldPost = toPost(remarkPlugins)

const texts: string[] = await Bun.file('corpus.json').json()
let affected = 0, drawnDiff = 0, badPlace = 0
const shown: string[] = []
for (const t of texts) {
  if (addedLines(t).length > 0) affected++
  const a = toHtml(oldPost.runSync(oldPost.parse(withQuotesEnded(t))) as never)
  const b = toHtml(newPost.runSync(newPost.parse(t)) as never)
  const strip = (h: string) => h.replace(/ data-lines="[0-9-]*"/g, "")
  if (strip(a) !== strip(b)) { drawnDiff++; if (shown.length < 10) shown.push('DRAWN ' + strip(a).slice(0,300) + '\n NEW ' + strip(b).slice(0,300)) }
  // Each text node with a place must stand at that place in the raw text.
  const tree = reader.runSync(reader.parse(t)) as Root
  walk<Nodes>([tree], (node) => {
    if (node.type === 'text' && node.position) {
      const { start, end } = node.position
      const slice = t.slice(start.offset, end.offset)
      const lineOk = t.slice(0, start.offset).split('\n').length === start.line
      if (!lineOk || (slice !== node.value && !slice.includes('\\') && !slice.includes('&') && !slice.includes('\u{E000}') && node.value.replaceAll('*', '') === node.value)) {
        badPlace++
        if (shown.length < 10) shown.push('PLACE ' + JSON.stringify(slice.slice(0, 40)) + ' vs ' + JSON.stringify(node.value.slice(0, 40)))
      }
    }
    return 'children' in node ? node.children : []
  })
}
console.log({ texts: texts.length, affected, drawnDiff, badPlace })
console.log(shown.join('\n'))
