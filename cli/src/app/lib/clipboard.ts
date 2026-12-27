import type { JSONContent } from '@tiptap/core'
import { DOMParser as Reader, type Schema, type Slice } from '@tiptap/pm/model'
import { walk } from '../../shared/walk.js'
import { written } from './draft.js'

const rich = 'h1, h2, h3, h4, h5, h6, a[href], ul, ol, strong, b, em, i, u, s, del, strike, code, pre, blockquote, [style*="font-weight:700"], [style*="font-style:italic"], [style*="line-through"], [style*="underline"]'

/** What was copied, as Markdown. A copy from a message box is Markdown already, and a table reads better as the plain text its app wrote for it. */
export function pastedText(data: DataTransfer, schema: Schema): string {
  const plain = data.getData('text/plain').replace(/\r\n?/g, '\n').replace(/^([ \t]*)[•◦▪‣·●○][ \t]+/gm, '$1- ')
  const html = data.getData('text/html')
  if (html === '' || html.includes('data-pm-slice')) return plain
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  body.querySelectorAll('button, svg, style, script, [aria-hidden=true], .select-none').forEach((each) => each.remove())
  body.querySelectorAll<HTMLElement>('b, strong').forEach((each) => /^(normal|400)$/.test(each.style.fontWeight) && each.replaceWith(...each.childNodes))
  body.querySelectorAll('a').forEach((link) => link.textContent.trim() === (link.getAttribute('href') ?? '').replace(/\/$/, '') && link.replaceWith(...link.childNodes))
  // Web pages and Google Docs underline every link, and a message shows a link by its color.
  body.querySelectorAll('a u').forEach((each) => each.replaceWith(...each.childNodes))
  body.querySelectorAll<HTMLElement>('a, a *').forEach((each) => each.style.textDecoration.includes('underline') && each.style.removeProperty('text-decoration'))
  if (body.querySelector(rich) === null || body.querySelector('table') !== null) return plain
  return written((Reader.fromSchema(schema).parse(body).toJSON() as JSONContent).content).trim() || plain
}

/** What a message box puts on the clipboard: the Markdown of what is selected, or the words alone inside one line. */
export function copiedText({ content, openStart }: Slice): string {
  let inside = content
  walk<number>([openStart], (open) => {
    if (open <= 1 || inside.childCount !== 1 || inside.firstChild!.isTextblock) return []
    inside = inside.firstChild!.content
    return [open - 1]
  })
  return written((inside.toJSON() as JSONContent[] | null) ?? [])
}
