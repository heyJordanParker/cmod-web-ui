import { InputRule, Mark } from '@tiptap/core'
import { isLinkable } from './draft.js'

/** Words that hold an address, drawn as the post draws them. Typing after one is not part of it. */
export const LinkMark = Mark.create({
  name: 'link',
  inclusive: false,
  addAttributes: () => ({ href: { default: '' } }),
  parseHTML: () => [{ tag: 'a[href]', getAttrs: (link) => isLinkable(link.getAttribute('href') ?? '') && null }],
  renderHTML: ({ mark }) => ['a', { href: mark.attrs['href'], title: mark.attrs['href'], class: 'message-link' }, 0],
  addInputRules() {
    return [
      new InputRule({
        find: /(?:^|[^!\]\\])(\[([^[\]\n]+)\]\(([^\s()]+)\))$/,
        handler: ({ state, range, match }) => {
          const [, written = '', words = '', address = ''] = match
          if (!isLinkable(address)) return null
          const from = range.from + match[0].length - written.length
          state.tr.delete(from + 1 + words.length, range.to).delete(from, from + 1)
          state.tr.addMark(from, from + words.length, this.type.create({ href: address })).removeStoredMark(this.type)
          return undefined
        },
      }),
    ]
  },
})
