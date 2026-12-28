import { toHtml } from 'hast-util-to-html'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import * as oldDraft from '../../../../cli/src/app/lib/draft.js'
import { markdownOf, rehypePlugins, treeOf as oldPost } from '../../../../cli/src/app/lib/text.js'
import { linkHashtags } from '../../../../cli/src/shared/labels.js'
import { linkReferences, linkSkills } from '../../../../cli/src/shared/mentions.js'
import * as newDraft from './draft.ts'
import { remarkPlugins } from './reader.ts'

const texts: string[] = await Bun.file('corpus.json').json()
const asText = (line: string) => (line === '' ? [] : [{ type: 'text', text: line }])
// markdownOf without its star rule, which moves into the reader
const newMarkdownOf = (text: string) => linkHashtags(linkSkills(linkReferences(text, undefined), new Map()))
const post = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype, { allowDangerousHtml: true }).use(rehypePlugins).freeze()
const plainPost = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype).freeze()
const newPost = (md: string) => { const p = md.includes('<') ? post : plainPost; return p.runSync(p.parse(md)) }
let boxDiff = 0, oldRound = 0, newRound = 0, postDiff = 0, oldThrow = 0, newThrow = 0
const shown: string[] = []
for (const t of texts) {
  let o: unknown, n: unknown
  try { o = oldDraft.docOf(t, asText) } catch { oldThrow++ }
  try { n = newDraft.docOf(t, asText) } catch (e) { newThrow++; if (shown.length < 30) shown.push('THROW ' + JSON.stringify(t.slice(0, 80)) + ' ' + e) }
  if (o && oldDraft.written((o as any).content) === t) oldRound++
  if (n && newDraft.written((n as any).content) === t) newRound++
  if (JSON.stringify(o) !== JSON.stringify(n)) { boxDiff++; if (shown.length < 30) shown.push('BOX ' + JSON.stringify(t.slice(0, 120))) }
  const a = toHtml(oldPost(markdownOf(t)) as never), b = toHtml(newPost(newMarkdownOf(t)) as never)
  if (a !== b) { postDiff++; if (shown.length < 30) shown.push('POST ' + JSON.stringify(t.slice(0, 120)) + '\n   old ' + a.slice(0, 200) + '\n   new ' + b.slice(0, 200)) }
}
console.log({ texts: texts.length, boxDiff, oldRound, newRound, postDiff, oldThrow, newThrow })
console.log(shown.join('\n'))
