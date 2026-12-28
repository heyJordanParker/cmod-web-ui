import { treeOf } from '../../../../cli/src/app/lib/text.ts'
const show = (n: any, d = 0): string[] => [
  `${'  '.repeat(d)}${n.type}${n.tagName ? ':' + n.tagName : ''}${n.value !== undefined ? ' ' + JSON.stringify(n.value) : ''} ${n.position ? `${n.position.start.offset}-${n.position.end.offset} (L${n.position.start.line}C${n.position.start.column})` : 'NOPOS'}${n.properties && Object.keys(n.properties).length ? ' ' + JSON.stringify(n.properties) : ''}`,
  ...(n.children ?? []).filter((c: any) => !(c.type === 'text' && c.value === '\n')).flatMap((c: any) => show(c, d + 1)),
]
for (const t of process.argv.slice(2)) { console.log('---', JSON.stringify(t)); console.log(show(treeOf(t)).join('\n')) }
