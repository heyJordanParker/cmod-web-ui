import * as old from '../../../../cli/src/app/lib/draft.js'
import { docOf, written } from './draft.ts'
const asText = (line: string) => (line === '' ? [] : [{ type: 'text', text: line }])
const texts: string[] = await Bun.file('corpus.json').json()
const fails = texts.filter((t) => written(docOf(t, asText).content) !== t)
const oldFails = new Set(texts.filter((t) => old.written(old.docOf(t, asText).content!) !== t))
console.log('new fails', fails.length, 'not failing before:', fails.filter((t) => !oldFails.has(t)).length)
const t = '**Agents follow threads nobody chose for them.**\n**WHICH WORK & WHICH AGENTS**'
console.log('Jordan new-line case round trips:', written(docOf(t, asText).content) === t)
for (const f of fails.slice(0, 6)) { const b = written(docOf(f, asText).content); let i = 0; while (f[i] === b[i]) i++; console.log(JSON.stringify(f.slice(Math.max(0, i - 30), i + 30)), '=>', JSON.stringify(b.slice(Math.max(0, i - 30), i + 30))) }
