import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { Plugin, TextSelection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'

type Range = { readonly from: number; readonly to: number }

/** A tag is one word of its own, whatever its name holds and whatever stands against it. These are the tags of a text. */
export type TagsOf = (doc: Node) => readonly Range[]

const letter = /[\p{L}\p{N}]/u
const words = new Intl.Segmenter(undefined, { granularity: 'word' })

const tagsBeside = (at: ResolvedPos, tagsOf: TagsOf) => tagsOf(at.doc).filter(({ from, to }) => from >= at.start() && to <= at.end())

/**
 * Where a step by word from `at` ends, when the browser would end it at `reach`. Words beside a tag end at its edge,
 * and a step that starts at a tag, or inside one, takes it to its far edge.
 */
export function wordStep(at: ResolvedPos, reach: number, tagsOf: TagsOf): number {
  const isBack = reach < at.pos
  const ahead = tagsBeside(at, tagsOf)
    .filter(({ from, to }) => (isBack ? from < at.pos : to > at.pos))
    .toSorted((a, b) => (isBack ? b.to - a.to : a.from - b.from))[0]
  if (ahead === undefined) return reach
  const [near, far] = isBack ? [ahead.to, ahead.from] : [ahead.from, ahead.to]
  const isPast = isBack ? reach < near : reach > near
  const isAtTag = isBack ? near >= at.pos : near <= at.pos
  if (isAtTag) return far
  if (!isPast) return reach
  return letter.test(at.doc.textBetween(Math.min(near, at.pos), Math.max(near, at.pos), ' ', ' ')) ? near : far
}

/** The word a double click at `at` selects beside or on a tag, or undefined when no tag touches it. */
export function wordAt(at: ResolvedPos, tagsOf: TagsOf): Range | undefined {
  const tags = tagsBeside(at, tagsOf)
  const on = tags.find(({ from, to }) => from <= at.pos && at.pos < to)
  if (on !== undefined) return on
  const start = Math.max(at.start(), ...tags.filter(({ to }) => to <= at.pos).map(({ to }) => to))
  const end = Math.min(at.end(), ...tags.filter(({ from }) => from > at.pos).map(({ from }) => from))
  const word = words.segment(at.doc.textBetween(start, end, ' ', ' ')).containing(at.pos - start)
  if (word === undefined) return undefined
  const from = start + word.index
  const to = from + word.segment.length
  return tags.some((tag) => tag.to === from || tag.from === to) ? { from, to } : undefined
}

/** Where the browser itself ends a step by word from the caret. */
function browserStep(view: EditorView, side: 'left' | 'right'): number | undefined {
  const selection = view.dom.ownerDocument.getSelection()
  if (selection === null || selection.focusNode === null) return undefined
  selection.modify('extend', side, 'word')
  return selection.focusNode !== null && view.dom.contains(selection.focusNode) ? view.posAtDOM(selection.focusNode, selection.focusOffset) : undefined
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Moves, selects, and deletes by word around tags. Every step no tag stands in the way of stays the browser's own. */
export const tagWords = (tagsOf: TagsOf) =>
  new Plugin({
    props: {
      handleKeyDown: (view, event) => {
        const side = event.key === 'ArrowLeft' ? 'left' : event.key === 'ArrowRight' ? 'right' : undefined
        if (side === undefined || event.metaKey || (isMac ? !event.altKey || event.ctrlKey : !event.ctrlKey || event.altKey)) return false
        const { selection, doc } = view.state
        if (!(selection instanceof TextSelection) || tagsBeside(selection.$head, tagsOf).length === 0) return false
        const reach = browserStep(view, side)
        if (reach === undefined) return false
        const to = wordStep(selection.$head, reach, tagsOf)
        view.dispatch(view.state.tr.setSelection(TextSelection.create(doc, event.shiftKey ? selection.anchor : to, to)).scrollIntoView())
        view.focus()
        return true
      },
      handleDoubleClick: (view, pos) => {
        const word = wordAt(view.state.doc.resolve(pos), tagsOf)
        if (word === undefined) return false
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, word.from, word.to)))
        return true
      },
      handleDOMEvents: {
        beforeinput: (view, event) => {
          const { selection, tr } = view.state
          const [range] = event.getTargetRanges()
          if (!/^deleteWord(Backward|Forward)$/.test(event.inputType) || !selection.empty || range === undefined) return false
          const isBack = event.inputType === 'deleteWordBackward'
          const reach = isBack ? view.posAtDOM(range.startContainer, range.startOffset) : view.posAtDOM(range.endContainer, range.endOffset)
          const to = wordStep(selection.$head, reach, tagsOf)
          if (to === reach) return false
          event.preventDefault()
          view.dispatch(tr.delete(Math.min(to, selection.head), Math.max(to, selection.head)).scrollIntoView())
          return true
        },
      },
    },
  })
