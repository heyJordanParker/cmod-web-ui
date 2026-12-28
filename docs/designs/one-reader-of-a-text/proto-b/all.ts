import { viaHtml, today } from './dom.ts'
const { markdownOf } = await import('../../../../cli/src/app/lib/text.ts')
const drafts = [
  'one\ntwo', 'a <u>b</u> c', 'no f*cking way, *no* f*cking', '- > a', 'ask [me@example.com] now',
    '', 'plain\n\n\nlines', '  indented ', 'text\n', '> a\n\nb', '> a\n\n', '> a\n\n\nb', '> a\n\n> b\n\nc', 'x\n> a', '```\n> not a quote\n\n```\ny', '```ts title="a.ts"\nconst a = 1\n```', 'open\n```\nx',
    '**a** b *c* ~~d~~ `e`', '***a***', 'snake_case __init__ _x_', '2 * 3 * 4', 'a\\*b', '- a\n- b', '- a\n  - b\n    1. c\n- d\n\ne', '3. a\n4. b', '- [ ] a\n- [x] b',
    '> **a**\n> - b\n\nc', '> [!note] T\n> b\n\nc', '> [a](http://b.c)\n\nd', '| a | b |\n| --- | --- |\n| **c** | d |', '# title\n\nwords', '- name: x\n  value:\n    deep: 1\n- b', 'a\n---\nb', '<details>\nx\n</details>', 'https://a.b/c_d_e',
    '[a.png](attachment:1) **[b.png](attachment:2)**', '### t ##\na\n\n# b', '#1 is not one', '# ', '> # q\n\nx', '- [a](https://b.c)\n- d', '> see [a](https://b.c)\n\nd', '**[a](https://b.c) d**', '[a **b** `c`](https://b.c)', '- a\n\n```\nx\n```\nb', '1. a\n   ```\n   x\n   ```\n2. b',
    '<u>a</u>', 'a<u>b</u>c', '<u>a **b** *c*</u> ~~d~~', '<u>[a](https://b.c)</u>', '- <u>a</u>\n- b', '> <u>a</u>\n\nb', '## <u>a</u>', '<u>a <u>b</u> c</u>', '* a\n* b', 'Hi @dent and /review #proposal', '![p](attachment:9)',
]
let bad = 0, todayBad = 0
for (const t of drafts) {
  const v = viaHtml(t, (x) => markdownOf(x)); const d = today(t)
  if (d !== t) todayBad++
  if (v.out !== t) { bad++; console.log(JSON.stringify(t).padEnd(42), '->', JSON.stringify(v.out)) }
}
console.log(`html path: ${bad}/${drafts.length} drafts change; today: ${todayBad}`)
