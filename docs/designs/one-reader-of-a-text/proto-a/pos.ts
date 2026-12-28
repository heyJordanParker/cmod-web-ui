import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { unified } from 'unified'
const full = unified().use(remarkParse).use(remarkGfm).use(remarkBreaks).freeze()
const show = (n: any, d = 0): string[] => [`${'  '.repeat(d)}${n.type}${n.value !== undefined ? ' ' + JSON.stringify(n.value) : ''}${n.url ? ' ' + n.url : ''} ${n.position ? `@${n.position.start.offset}-${n.position.end.offset}` : 'NO POSITION'}`, ...(n.children ?? []).flatMap((c: any) => show(c, d + 1))]
for (const t of ['ask [me@example.com] now', 'see www.a.com and https://b.c/d x', 'mail me@example.com', 'a\nb', '**a\nb**', '> a\n> b']) {
  console.log('---', JSON.stringify(t)); console.log(show(full.runSync(full.parse(t))).join('\n'))
}
