import { docOf } from './hast-draft.ts'
const L = '../../../../cli/src/'
const { written, docOf: todayDoc } = await import(L + 'app/lib/draft.ts')
const { treeOf, markdownOf, withQuotesEnded } = await import(L + 'app/lib/text.ts')
const { toHtml } = await import('../../../../cli/node_modules/hast-util-to-html/index.js')
const asText = (l: string) => (l === '' ? [] : [{ type: 'text', text: l }])
const shape = (bs: any[]): unknown[] => bs.map(({ type, text, content }) => (type === 'text' ? text : [type, ...shape(content ?? [])]))
for (const t of ['> a\nb']) {
  console.log(JSON.stringify(t), '\n today box:', JSON.stringify(shape(todayDoc(t, asText).content)), '\n spike box:', JSON.stringify(shape(docOf(t, asText).content!)), '\n post:', toHtml(treeOf(withQuotesEnded(markdownOf(t))) as any).replace(/\n/g, ''))
}
