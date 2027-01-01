import { Plugin, TextSelection } from '@tiptap/pm/state'
import type { TagsOf } from '../../lib/tag-words.js'

type Range = { readonly from: number; readonly to: number }

const letter = /[\p{L}\p{N}]/u

/**
 * A tag is dragged whole, as a word of its own, and lands as a word of its own: a space stands between it and a word it
 * is dropped against, and the gap it leaves holds one space. One undo takes the move back.
 */
export function dragChips(tagsOf: TagsOf): Plugin {
  let dragged: Range | undefined
  return new Plugin({
    props: {
      handleDOMEvents: {
        dragstart: (view, event) => {
          dragged = undefined
          const chip = event.target instanceof Element ? event.target.closest('.message-tag') : null
          if (chip === null || !view.dom.contains(chip)) return false
          const at = view.posAtDOM(chip, 0)
          dragged = tagsOf(view.state.doc).find(({ from, to }) => from <= at && at < to)
          // ProseMirror's own drag then carries the selected text, its picture, and its clipboard forms.
          if (dragged !== undefined) view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, dragged.from, dragged.to)))
          return false
        },
        dragend: () => {
          dragged = undefined
          return false
        },
      },
      handleDrop: (view, event, _slice, moved) => {
        const chip = dragged
        dragged = undefined
        if (chip === undefined || !moved) return false
        const place = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        if (place === undefined) return false
        if (place >= chip.from && place <= chip.to) return true
        const { doc } = view.state
        const isWord = (from: number, to: number) => from >= 0 && to <= doc.content.size && letter.test(doc.textBetween(from, to, ' ', ' '))
        const isSpace = (from: number, to: number) => from >= 0 && to <= doc.content.size && doc.textBetween(from, to, '\n', '\n') === ' '
        const moving = doc.slice(chip.from, chip.to)
        const tr = view.state.tr
        tr.delete(chip.from, isSpace(chip.from - 1, chip.from) && isSpace(chip.to, chip.to + 1) ? chip.to + 1 : chip.to)
        const at = tr.mapping.map(place)
        const spaceBefore = isWord(place - 1, place) ? ' ' : ''
        if (isWord(place, place + 1)) tr.insertText(' ', at)
        tr.replace(at, at, moving)
        if (spaceBefore !== '') tr.insertText(spaceBefore, at)
        tr.setSelection(TextSelection.create(tr.doc, at + spaceBefore.length + moving.size))
        view.dispatch(tr.setMeta('uiEvent', 'drop').scrollIntoView())
        view.focus()
        return true
      },
    },
  })
}
