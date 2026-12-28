import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import { rehypePlugins, withQuotesEnded } from '../../../../cli/src/app/lib/text.js'
import { docOf, written } from './draft.ts'
import { remarkPlugins } from './reader.ts'
const asText = (line: string) => (line === '' ? [] : [{ type: 'text', text: line }])
const texts: string[] = await Bun.file('corpus.json').json()
const hit = texts.filter((t) => withQuotesEnded(t) !== t)
console.log('posts where withQuotesEnded changes the text:', hit.length, 'of', texts.length)
const t = '> a\nb'
console.log(JSON.stringify(docOf(t, asText).content), written(docOf(t, asText).content!) === t)
console.log(renderToStaticMarkup(ReactMarkdown({ remarkPlugins, rehypePlugins, children: withQuotesEnded(t) })))
let t0 = performance.now(); for (const x of texts) docOf(x, asText); console.log('new docOf all ms', Math.round(performance.now() - t0))
const old = await import('../../../../cli/src/app/lib/draft.js')
t0 = performance.now(); for (const x of texts) old.docOf(x, asText); console.log('old docOf all ms', Math.round(performance.now() - t0))
t0 = performance.now(); for (const x of texts) docOf(x, asText); console.log('new docOf all ms (warm)', Math.round(performance.now() - t0))
t0 = performance.now(); for (const x of texts) old.docOf(x, asText); console.log('old docOf all ms (warm)', Math.round(performance.now() - t0))
