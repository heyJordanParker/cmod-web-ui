import { docOf } from './hast-draft.ts'
const { written } = await import('../../../../cli/src/app/lib/draft.ts')
const { docOf: todayDoc } = await import('../../../../cli/src/app/lib/draft.ts')
const src = await Bun.file('./all.ts').text()
const drafts: string[] = eval(src.slice(src.indexOf('const drafts = ') + 15, src.indexOf(']\nlet bad') + 1))
const asText = (l: string) => (l === '' ? [] : [{ type: 'text', text: l }])
const shape = (bs: any[]): unknown[] => bs.map(({ type, text, marks, content }) => (type === 'text' ? [text, ...(marks ?? []).map((m: any) => m.type)].join('|') : [type, ...shape(content ?? [])]))
let back = 0, same = 0
for (const t of drafts) {
  let out: string, b: any
  try { b = docOf(t, asText).content; out = written(b) } catch (e) { console.log('THROW', JSON.stringify(t), String(e).slice(0, 120)); continue }
  const a = todayDoc(t, asText).content
  if (out === t) back++; else console.log('TEXT ', JSON.stringify(t), '->', JSON.stringify(out))
  if (JSON.stringify(shape(a)) === JSON.stringify(shape(b))) same++; else console.log('DRAWN', JSON.stringify(t), '\n   today', JSON.stringify(shape(a)), '\n   hast ', JSON.stringify(shape(b)))
}
console.log(`hast walk: ${back}/${drafts.length} written back letter for letter; ${same}/${drafts.length} drawn as today`)
