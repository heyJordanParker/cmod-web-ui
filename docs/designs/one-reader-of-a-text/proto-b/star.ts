const { treeOf, markdownOf, starInWord } = await import('../../../../cli/src/app/lib/text.ts')
const { toHtml } = await import('../../../../cli/node_modules/hast-util-to-html/index.js')
const { walk } = await import('../../../../cli/src/shared/walk.ts')
const own = '\u{E000}'
const inReader = (t: string) => { const tree = structuredClone(treeOf(t.replace(starInWord, own))); walk([tree], (n: any) => { if ('value' in n) n.value = n.value.replaceAll(own, '*'); if (n.properties?.href) n.properties.href = String(n.properties.href).replaceAll(own, '*'); return n.children ?? [] }); return tree }
for (const t of ['no f*cking way, *no* f*cking', '`f*ck` and\n```\na f*ck\n```', '[x](https://a.b/c*d)', '2*3*4']) {
  const post = toHtml(treeOf(markdownOf(t))), b = toHtml(inReader(t))
  console.log(JSON.stringify(t), post === b ? 'SAME' : `DIFF\n  post: ${post}\n  rule-in-reader: ${b}`)
}
