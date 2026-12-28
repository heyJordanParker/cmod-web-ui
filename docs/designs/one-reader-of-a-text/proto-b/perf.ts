const { treeOf } = await import('../../../../cli/src/app/lib/text.ts')
const { docOf } = await import('../../../../cli/src/app/lib/draft.ts')
const fs = await import('fs')
const ux = fs.readFileSync('../../../../UX.md', 'utf8')
const reply = 'Ship it, but **check** the `diff` first.\n- one\n- two\n> why\n\nthanks'
const time = (f: () => unknown, n: number) => { f(); const s = performance.now(); for (let i = 0; i < n; i++) f(); return ((performance.now() - s) / n).toFixed(2) + ' ms' }
for (const [name, t] of [['reply', reply], ['reply with <u>', reply + ' <u>x</u>'], ['UX.md ' + ux.length, ux]] as const) {
  let i = 0
  console.log(name.padEnd(16), 'docOf today:', time(() => docOf(t + ' ' + i++, (l: string) => [{ type: 'text', text: l }]), 20), '| text.ts treeOf (uncached):', time(() => treeOf(t + ' ' + i++), 20))
}
