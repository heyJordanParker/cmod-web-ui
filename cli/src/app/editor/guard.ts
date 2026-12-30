import type { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import type { Transaction } from '@tiptap/pm/state'
import type { StoreApi } from 'zustand/vanilla'
import { writtenIn } from '../lib/draft.js'
import type { BoxOptions, Look, Stored } from './types.js'

const watched = ['keydown', 'keypress', 'beforeinput', 'input', 'compositionstart', 'compositionend', 'paste', 'cut', 'copy', 'drop', 'mousedown'] as const

/** Closes a box on the first error of its own code, and hands on the text that stood in it. */
export function guardOf(editor: () => Editor, stored: Stored, look: StoreApi<Look>, onFail: BoxOptions['onFail']) {
  let tried: Node | undefined
  let isClosed = false
  const listening = new AbortController()

  const close = () => {
    if (isClosed) return
    isClosed = true
    listening.abort()
    editor().destroy()
  }

  /** The text that stands on the screen, with the letter that failed when the box can still read it. */
  const textNow = (): string => {
    for (const doc of [tried, editor().state.doc]) {
      try {
        if (doc !== undefined) return writtenIn(doc)
      } catch {
        continue
      }
    }
    return stored.text
  }
  const fail = (error: unknown) => {
    if (isClosed) return
    const [text, wasFocused] = [textNow(), look.getState().isFocused]
    isClosed = true
    listening.abort()
    onFail(error, text, wasFocused)
    // The editor may be in the middle of this very letter, so it is taken down after it.
    setTimeout(() => editor().destroy())
  }
  const safely = <Given extends readonly unknown[]>(run: (...given: Given) => void) => (...given: Given): void => {
    if (isClosed) return
    try {
      run(...given)
    } catch (error) {
      fail(error)
    }
  }

  /** Each step of the editor goes through here, so an error of the box's own code ends in it. */
  const dispatch = safely((tr: Transaction) => {
    tried = tr.docChanged ? tr.doc : undefined
    editor()['dispatchTransaction'](tr)
    tried = undefined
  })

  /** Takes the errors thrown while the box works on an event, so an error of the page's other code is not taken for the box's. */
  const watch = () => {
    let isInEvent = false
    window.addEventListener('error', ({ error }) => isInEvent && fail(error), { signal: listening.signal })
    for (const name of watched)
      editor().view.dom.addEventListener(name, () => {
        isInEvent = true
        setTimeout(() => (isInEvent = false))
      }, { capture: true })
  }

  return { close, safely, dispatch, watch }
}

export type Guard = ReturnType<typeof guardOf>
