import { toHtml } from 'hast-util-to-html'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { markdownOf, rehypePlugins, treeOf as oldPost } from '../../../../cli/src/app/lib/text.js'
import { remarkPlugins } from './reader.ts'
import { linkHashtags } from '../../../../cli/src/shared/labels.js'
import { linkReferences, linkSkills } from '../../../../cli/src/shared/mentions.js'
const texts: string[] = await Bun.file('corpus.json').json()
const t = texts.find((x) => x.startsWith('Agents answer you in words you have never seen'))!
const post = unified().use(remarkParse).use(remarkPlugins).use(remarkRehype, { allowDangerousHtml: true }).use(rehypePlugins).freeze()
const a = toHtml(oldPost(markdownOf(t)) as never).split('\n'), b = toHtml(post.runSync(post.parse(linkHashtags(linkSkills(linkReferences(t, undefined), new Map())))) as never).split('\n')
a.forEach((l, i) => { if (l !== b[i]) console.log('old', l, '\nnew', b[i]) })
