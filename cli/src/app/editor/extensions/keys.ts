import { Extension, type Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import type { StoreApi } from 'zustand/vanilla'
import { nextAt, stepOf } from '../../../shared/row-step.js'
import type { Show } from '../look.js'
import type { Look } from '../types.js'
import { listIn, type Suggestions } from './suggestions.js'

const isMac = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '')

type KeysOptions = { readonly editor: () => Editor; readonly look: StoreApi<Look>; readonly show: Show; readonly suggestions: Suggestions; readonly canLink: (editor: Editor) => boolean }

/** What the box does with a key before anything else does: the link key, the keys of an open list, and Enter. */
export function boxKeys({ editor, look, show, suggestions, canLink }: KeysOptions) {
  let keys: Plugin
  const onKey = (view: EditorView, event: KeyboardEvent): boolean => {
    if (event.key === 'k' && (isMac ? event.metaKey : event.ctrlKey) && canLink(editor())) {
      event.preventDefault()
      event.stopPropagation()
      show({ isLinking: true })
      return true
    }
    if (event.isComposing) return false
    const list = look.getState().isFocused ? listIn(view.state) : null
    const step = stepOf(event)
    const isRowKey = step !== 0 || event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)
    const choices = list === null || !isRowKey ? [] : suggestions.rowsOf(list)
    if (list !== null && choices.length > 0) {
      // The first suggestion is the lowest.
      if (step !== 0) suggestions.point(nextAt(choices.length, Math.min(list.picked, choices.length - 1), step === 1 ? -1 : 1, true))
      else suggestions.pick(choices[list.picked] ?? choices[0]!)
      return true
    }
    if (event.key !== 'Enter') return false
    if (event.shiftKey) {
      const plainEnter = new KeyboardEvent('keydown', { key: 'Enter' })
      view.someProp('handleKeyDown', (press) => press !== keys.props.handleKeyDown && press(view, plainEnter))
      return true
    }
    if (!event.metaKey && !event.ctrlKey && matchMedia('(pointer: coarse)').matches) return false
    view.dom.closest('form')?.requestSubmit()
    return true
  }
  keys = new Plugin({ key: new PluginKey('boxKeys'), props: { handleKeyDown: onKey } })
  return Extension.create({ name: 'boxKeys', priority: 10_000, addProseMirrorPlugins: () => [keys] })
}
