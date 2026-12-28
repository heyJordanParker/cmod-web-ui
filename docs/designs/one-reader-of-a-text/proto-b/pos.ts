import { treeOf } from '../../../../cli/src/app/lib/text.ts'
const show = (n: any, d = 0): string[] => [
  `${'  '.repeat(d)}${n.type}${n.tagName ? ':' + n.tagName : ''}${n.value !== undefined ? ' ' + JSON.stringify(n.value) : ''} ${n.position ? n.position.start.offset + '-' + n.position.end.offset : 'NOPOS'}`,
  ...(n.children ?? []).flatMap((c: any) => show(c, d + 1)),
]
for (const t of ['a\\*b __init__ x', 'a <u>b **c**</u>', '| a | b |\n| --- | --- |\n| c | d |', '### t ##', '* a\n* b', 'https://a.b/c_d_e', 'one\ntwo']) {
  console.log('---', JSON.stringify(t)); console.log(show(treeOf(t)).join('\n'))
}
