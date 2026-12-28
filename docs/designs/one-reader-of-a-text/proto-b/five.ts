import { docOf } from './hast-draft.ts'
const L = '../../../../cli/src/'
const { written, docOf: todayDoc } = await import(L + 'app/lib/draft.ts')
const { treeOf, markdownOf } = await import(L + 'app/lib/text.ts')
const { aroundPlaces } = await import(L + 'shared/attachments.ts')
const { partsOf } = await import(L + 'shared/mentions.ts')
const { toHtml } = await import('../../../../cli/node_modules/hast-util-to-html/index.js')
const names = [{ id: 'dent', name: 'dent' }]
const inlineOf = (line: string): any[] => aroundPlaces(line).flatMap((p: any) => typeof p !== 'string' ? [{ type: 'attachment', attrs: p }] : partsOf(p, names).map(({ text, tag }: any) => tag === undefined ? { type: 'text', text } : { type: 'text', text, marks: [{ type: 'tag', attrs: { ...tag, written: text, label: text } }] }))
const shape = (bs: any[]): unknown[] => bs.map(({ type, text, marks, content, attrs }) => (type === 'text' ? [text, ...(marks ?? []).map((m: any) => m.type)].join('|') : type === 'attachment' ? `pill:${attrs.name}` : [type, ...shape(content ?? [])]))
for (const t of ['one\ntwo', 'a <u>b</u> c', 'no f*cking way, *no* f*cking', '- > a', 'ask [me@example.com] now', 'Hi @dent see [a.png](attachment:1) **[b.png](attachment:2)** `@dent`']) {
  const b = docOf(t, inlineOf).content!, a = todayDoc(t, inlineOf).content!
  console.log(JSON.stringify(t), '\n  box writes back:', written(b) === t ? 'same text' : JSON.stringify(written(b)), '| drawn as today:', JSON.stringify(shape(a)) === JSON.stringify(shape(b)), '\n  box :', JSON.stringify(shape(b)), '\n  post:', toHtml(treeOf(markdownOf(t)) as any).replace(/\n/g, ''))
}
