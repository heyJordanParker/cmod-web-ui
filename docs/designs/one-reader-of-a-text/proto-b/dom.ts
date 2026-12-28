import { Window } from 'happy-dom'
const win = new Window()
Object.assign(globalThis, { window: win, document: win.document, DOMParser: win.DOMParser, Node: win.Node, HTMLElement: win.HTMLElement, navigator: win.navigator, sessionStorage: win.sessionStorage, localStorage: win.localStorage, location: win.location, matchMedia: win.matchMedia.bind(win) })
const A = '../../../../cli/src/app/'
const { getSchema } = await import(A + '../../node_modules/@tiptap/core/dist/index.js')
const { StarterKit } = await import(A + '../../node_modules/@tiptap/starter-kit/dist/index.js')
const { Heading } = await import(A + '../../node_modules/@tiptap/extension-heading/dist/index.js')
const { DOMParser: PMReader } = await import(A + '../../node_modules/@tiptap/pm/dist/model/index.js')
const { toHtml } = await import(A + '../../node_modules/hast-util-to-html/index.js')
const { LinkMark } = await import(A + 'lib/named-link.ts')
const { TagMark } = await import(A + 'lib/tag.ts')
const { Node: TNode } = await import(A + '../../node_modules/@tiptap/core/dist/index.js')
const Quote = TNode.create({ name: 'quote', group: 'block', atom: true, addAttributes: () => ({ written: { default: '' } }), parseHTML: () => [] })
const AttachmentNode = TNode.create({ name: 'attachment', group: 'inline', inline: true, atom: true, addAttributes: () => ({ id: { default: '' }, name: { default: '' } }), parseHTML: () => [] })
const { treeOf, markdownOf } = await import(A + 'lib/text.ts')
const { written, docOf } = await import(A + 'lib/draft.ts')
const Styling = StarterKit.configure({ heading: false, horizontalRule: false, hardBreak: false, link: false, dropcursor: false, gapcursor: false, trailingNode: false })
export const schema = getSchema([Styling, Heading, LinkMark, TagMark, Quote, AttachmentNode])
export const viaHtml = (text: string, md = (t: string) => t) => {
  const html = toHtml(treeOf(md(text)) as any)
  const body = new win.DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body
  return { html, out: written((PMReader.fromSchema(schema).parse(body as any).toJSON() as any).content) }
}
export const today = (text: string) => written(docOf(text, (l: string) => (l === '' ? [] : [{ type: 'text', text: l }])).content)
