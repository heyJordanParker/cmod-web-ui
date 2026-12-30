import type { Editor } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { TextSelection } from '@tiptap/pm/state'
import { writtenIn } from '../lib/draft.js'
import { withBoth } from './changes.js'
import type { Content } from './content.js'
import type { Guard } from './guard.js'
import type { BoxOptions, Stored } from './types.js'

type OutsideOptions = { readonly editor: () => Editor; readonly content: Content; readonly stored: Stored; readonly safely: Guard['safely']; readonly onWrite: BoxOptions['onWrite'] }

/** Takes a text written somewhere else into the box, also while the phone's keyboard composes a word. */
export function outsideOf({ editor, content: { textOf, read }, stored, safely, onWrite }: OutsideOptions) {
  /** Puts another text in, by the one part of it that differs, so the cursor keeps its place in the rest. */
  const enterNow = (text: string, isOwn: boolean): void => {
    const { state, view } = editor()
    if (text === textOf(state.doc)) return
    stored.text = text
    const next = state.schema.nodeFromJSON(read(text))
    // A typed name is a chip once its text is read, so the two are compared as they are read, where their places are the same.
    const same = state.schema.nodeFromJSON(read(textOf(state.doc)))
    const before = same.content.size === state.doc.content.size ? same : state.doc
    const start = before.content.findDiffStart(next.content)
    const ends = before.content.findDiffEnd(next.content)
    const part = state.tr
    if (start !== null && ends !== null) {
      const overlap = Math.max(0, start - Math.min(ends.a, ends.b))
      part.replace(start, ends.a + overlap, next.slice(start, ends.b + overlap))
    }
    const tr = writtenIn(part.doc) === text ? part : state.tr.replaceWith(0, state.doc.content.size, next.content)
    if (isOwn) closeHistory(tr)
    else tr.setMeta('addToHistory', false)
    if (isOwn || !view.hasFocus() || textOf(state.doc) === '') tr.setSelection(TextSelection.atEnd(tr.doc))
    view.dispatch(isOwn && view.hasFocus() ? tr.scrollIntoView() : tr)
    if (textOf(editor().state.doc) !== text) onWrite((stored.text = textOf(editor().state.doc)))
  }

  /** The text as the box held it when the phone's keyboard began a word, and the text that came in since. */
  let word: { readonly base: string; readonly outside: { readonly text: string; readonly isOwn: boolean } | undefined } | undefined
  const endWord = safely(() => {
    if (editor().view.composing) return
    const ended = word
    word = undefined
    if (ended?.outside !== undefined) enterNow(withBoth(ended.base, textOf(editor().state.doc), ended.outside.text), ended.outside.isOwn)
  })

  const enter = safely((text: string, isOwn: boolean) => {
    if (text === stored.text) return
    if (word === undefined) return enterNow(text, isOwn)
    stored.text = text
    word = { base: word.base, outside: { text, isOwn: isOwn || word.outside?.isOwn === true } }
  })

  const composing = {
    compositionstart: () => {
      word = { base: textOf(editor().state.doc), outside: undefined }
      return false
    },
    compositionend: () => {
      setTimeout(endWord, 50)
      return false
    },
  }

  return { enter, composing }
}
