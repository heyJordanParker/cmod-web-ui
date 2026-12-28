import { toHtml } from 'hast-util-to-html'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { markdownOf, rehypePlugins, treeOf as oldPost } from '../../../../cli/src/app/lib/text.js'
import { remarkPlugins } from './reader.ts'
const post = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype, { allowDangerousHtml: true }).use(rehypePlugins).freeze()
for (const t of ['a <u>b</u> c', '<u>a **b** *c*</u>', '**a <u>b** c</u>', 'a <u>b', '<u>a <u>b</u> c</u>', '- <u>a</u>\n> b <u>c</u>', '<u>[a](https://b.c)</u>', 'x <u class="y">z</u>']) {
  const a = toHtml(oldPost(markdownOf(t)) as never), b = toHtml(post.runSync(post.parse(t)) as never)
  console.log(a === b ? 'same' : 'DIFF', JSON.stringify(t)); if (a !== b) console.log('  old', a, '\n  new', b)
}
