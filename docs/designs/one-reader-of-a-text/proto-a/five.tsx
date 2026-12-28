import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import { rehypePlugins } from '../../../../cli/src/app/lib/text.js'
import { linkHashtags } from '../../../../cli/src/shared/labels.js'
import { linkReferences, linkSkills } from '../../../../cli/src/shared/mentions.js'
import * as oldDraft from '../../../../cli/src/app/lib/draft.js'
import { docOf, written } from './draft.ts'
import { remarkPlugins } from './reader.ts'
const asText = (line: string) => (line === '' ? [] : [{ type: 'text', text: line }])
const md = (t: string) => linkHashtags(linkSkills(linkReferences(t, undefined), new Map()))
const post = (t: string) => renderToStaticMarkup(ReactMarkdown({ remarkPlugins, rehypePlugins, children: md(t) }))
const shape = (b: any[]): unknown[] => b.map(({ type, text, marks, content }) => (type === 'text' ? [text, ...(marks ?? []).map((m: any) => m.type)].join('|') : [type, ...shape(content ?? [])]))
for (const t of ['first line\nsecond line', '**a\nb**', 'a <u>b **c**</u> d', 'no f*cking way, *no*', '- > a', '1. > a\n   > b\n2. c', 'ask [me@example.com] now', '- [me@example.com]', '```diff title="what the f*ck"\nx\n```']) {
  const back = written(docOf(t, asText).content)
  console.log(JSON.stringify(t), '| box back same:', back === t, '| post same:', post(back) === post(t), '| old box back same:', oldDraft.written(oldDraft.docOf(t, asText).content!) === t)
  console.log('   box ', JSON.stringify(shape(docOf(t, asText).content!)))
  console.log('   post', post(t).replace(/\n/g, ''))
}
