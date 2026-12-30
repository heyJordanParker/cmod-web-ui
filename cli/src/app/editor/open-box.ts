import { Editor } from '@tiptap/core'
import type { Transaction } from '@tiptap/pm/state'
import { copiedText } from '../lib/clipboard.js'
import { LinkMark } from '../lib/named-link.js'
import { TagMark } from '../lib/tag.js'
import { putFiles, takeFileOut } from './attached.js'
import { isBlank } from './changes.js'
import { contentOf } from './content.js'
import { boxKeys } from './extensions/keys.js'
import { LeaveBlock, QuoteOut } from './extensions/quote.js'
import { LineHeading, StarBold, StarItalic, Styling } from './extensions/styling.js'
import { isSameList, listIn, suggestionsOf } from './extensions/suggestions.js'
import { drawNamesAgain, tagNames } from './extensions/tags.js'
import { guardOf } from './guard.js'
import { lookOf } from './look.js'
import { outsideOf } from './outside.js'
import { pasteInto } from './paste.js'
import type { Box, BoxOptions, Knows, Stored } from './types.js'

/** Opens a box on a text. From then on its editor alone holds the text, and React draws none of it. */
export function openBox({ text: first, knows: given, label, id, className, isFocusedFirst, drawn, canLink, onWrite, onPick, onFail }: BoxOptions): Box {
  /** Made once everything it works with is. */
  let editor: Editor
  const current = () => editor
  let knows = given
  const knowsNow = () => knows
  const stored: Stored = { text: first }

  const content = contentOf(knowsNow)
  const { look, show } = lookOf(isBlank(first))
  const guard = guardOf(current, stored, look, onFail)
  const outside = outsideOf({ editor: current, content, stored, safely: guard.safely, onWrite })
  const suggestions = suggestionsOf(content, knowsNow, current, onPick)
  const keys = boxKeys({ editor: current, look, show, suggestions, canLink })

  editor = new Editor({
    // A plugin of a later extension goes first, so the order here is the order keys and paste are tried in.
    extensions: [keys, Styling, ...drawn, LineHeading, LinkMark, StarBold, StarItalic, QuoteOut, LeaveBlock, TagMark, tagNames(content, knowsNow), suggestions.extension],
    content: content.read(first),
    autofocus: isFocusedFirst ? 'end' : false,
    enablePasteRules: false,
    enableContentCheck: true,
    onContentError: ({ error }) => {
      throw error
    },
    editorProps: {
      attributes: { ...(id === undefined ? {} : { id }), role: 'combobox', 'aria-multiline': 'true', 'aria-label': label, 'aria-autocomplete': 'list', 'aria-expanded': 'false', class: className },
      clipboardTextSerializer: copiedText,
      handlePaste: pasteInto(content),
      handleDOMEvents: outside.composing,
      ...({ dispatchTransaction: (tr: Transaction) => guard.dispatch(tr) } as object),
    },
    onTransaction: () => {
      const next = listIn(editor.state)
      const now = look.getState().list
      show({ isEmpty: isBlank(content.textOf(editor.state.doc)), ...(isSameList(now, next) ? {} : { list: next }) })
    },
    onUpdate: () => {
      const next = content.textOf(editor.state.doc)
      // A chip that takes its new name changes what is drawn, and nobody wrote that.
      if (next === stored.text) return
      stored.text = next
      onWrite(next)
    },
    onFocus: () => show({ isFocused: true }),
    onBlur: () => show({ isFocused: false }),
  })
  guard.watch()

  return {
    editor,
    look,
    rowsOf: suggestions.rowsOf,
    close: guard.close,
    link: (isLinking) => show({ isLinking }),
    pick: guard.safely(suggestions.pick),
    point: guard.safely(suggestions.point),
    enter: outside.enter,
    know: guard.safely((next: Knows) => {
      const skillsCameIn = knows.skills === undefined && next.skills !== undefined
      knows = next
      drawNamesAgain(editor, content, skillsCameIn)
    }),
    put: guard.safely((files, at) => putFiles(editor, files, at)),
    takeOut: guard.safely((file) => takeFileOut(editor, file)),
  }
}
