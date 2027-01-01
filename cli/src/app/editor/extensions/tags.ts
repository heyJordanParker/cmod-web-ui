import { Extension, type Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { partsOf } from '../../../shared/mentions.js'
import { tagsIn, typedIn, type TagAttrs } from '../../lib/tag.js'
import { tagWords } from '../../lib/tag-words.js'
import { dragChips } from './drag-chips.js'
import type { Content } from '../content.js'
import type { Knows } from '../types.js'

const namesKey = new PluginKey<DecorationSet>('names')

/** Draws a whole typed name as the chip its post will show, and steps over every tag as one word. */
export function tagNames(content: Content, knows: () => Knows) {
  /** It stays text, so it is typed on and deleted as text. */
  const typedNames = (doc: Node) => typedIn(doc, (text) => partsOf(text, knows().known.names, content.skillsHere(doc).names, content.hashtagsNow()))
  const namesIn = (doc: Node): DecorationSet => DecorationSet.create(doc, typedNames(doc).map(({ from, to, tag }) => Decoration.inline(from, to, { 'data-tag': tag.kind, role: 'mark', class: 'message-tag', draggable: 'true' })))
  const tagsOf = (doc: Node) => [...tagsIn(doc).map(({ from, text }) => ({ from, to: from + text.length })), ...typedNames(doc)]
  const words = tagWords(tagsOf)
  const names = new Plugin<DecorationSet>({
    key: namesKey,
    state: {
      init: (_, { doc }) => namesIn(doc),
      apply: (tr, drawnNames, before, after) => (tr.docChanged || tr.getMeta(namesKey) === true || before.doc !== after.doc ? namesIn(after.doc) : drawnNames),
    },
    props: { decorations: (state) => namesKey.getState(state) },
  })
  return Extension.create({ name: 'tagNames', addProseMirrorPlugins: () => [names, words, dragChips(tagsOf)] })
}

/** Draws the names again once the box knows other things. `skillsCameIn` says the Skills are known now and were not before. */
export function drawNamesAgain(editor: Editor, content: Content, skillsCameIn: boolean): void {
  const { schema, doc, tr } = editor.state
  // A Skill's name is a chip once the Skills are known, and in a text being written it is drawn as one already.
  if (skillsCameIn && !editor.view.hasFocus() && content.textOf(doc).includes('/')) tr.replaceWith(0, doc.content.size, schema.nodeFromJSON(content.read(content.textOf(doc))).content)
  else
    for (const { from, text, mark } of tagsIn(doc).toReversed()) {
      const attrs = mark.attrs as TagAttrs
      const shown = content.labelOf(attrs, attrs.written)
      if (shown !== attrs.label) tr.replaceWith(from, from + text.length, schema.text(shown, [mark.type.create({ ...attrs, label: shown })]))
    }
  editor.view.dispatch(tr.setMeta(namesKey, true).setMeta('addToHistory', false))
}
