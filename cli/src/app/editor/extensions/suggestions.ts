import { Extension, type Editor } from '@tiptap/core'
import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Suggestion } from '@tiptap/suggestion'
import { choicesFor, startsName, type Choice } from '../../../shared/known.js'
import { hashtagChoices } from '../../../shared/labels.js'
import type { Tag } from '../../../shared/mentions.js'
import type { Picks } from '../../../shared/picks.js'
import { skillChoices } from '../../../shared/skills.js'
import { restOfName, typedAt, type Trigger } from '../../../shared/typed.js'
import { ownLetters, tagOf, type TagAttrs } from '../../lib/tag.js'
import { placeAsWord } from '../as-word.js'
import type { Content } from '../content.js'
import type { Knows, List } from '../types.js'

const triggers = ['@', '/', '#'] as const
const suggestionKeys: Readonly<Record<Trigger, PluginKey>> = { '@': new PluginKey('suggest@'), '/': new PluginKey('suggest/'), '#': new PluginKey('suggest#') }

type OpenList = { readonly of: string; readonly order: Picks; readonly picked: number } | null
const listKey = new PluginKey<OpenList>('list')

const plainText = (node: Node | null) => (node?.isText && tagOf(node) === undefined ? (node.text ?? '') : '')

/** A name in code or in a quote tags nobody. */
const tagsNobody = (at: ResolvedPos) => at.parent.type.spec.code === true || at.marks().some((mark) => mark.type.name === 'code') || at.node(1)?.type.name === 'blockquote'

type Open = { readonly trigger: Trigger; readonly query: string; readonly range: List['range'] }
const openIn = (state: EditorState): Open | undefined => {
  for (const trigger of triggers) {
    const held = suggestionKeys[trigger].getState(state) as { readonly active: boolean; readonly query: string | null; readonly range: List['range'] } | undefined
    if (held?.active === true) return { trigger, query: held.query ?? '', range: held.range }
  }
  return undefined
}
export const listIn = (state: EditorState): List | null => {
  const open = openIn(state)
  const held = listKey.getState(state)
  return open === undefined || held == null ? null : { ...open, order: held.order, picked: held.picked }
}
export const isSameList = (a: List | null, b: List | null) => a === b || (a !== null && b !== null && a.trigger === b.trigger && a.query === b.query && a.picked === b.picked && a.order === b.order && a.range.from === b.range.from && a.range.to === b.range.to)

/** The lists that `@`, `/`, and `#` open: their rows, the picked one, and what picking it writes. */
export function suggestionsOf(content: Content, knows: () => Knows, editor: () => Editor, onPick: (tag: Tag) => void) {
  const choicesOf = (trigger: Trigger, query: string, doc: Node, order: Picks): readonly Choice[] => {
    if (trigger === '@') return choicesFor(query, knows().known, new Date(), order)
    if (trigger === '#') return content.hashtagsNow() === undefined ? [] : hashtagChoices(query, order)
    const { names, readers } = content.skillsHere(doc)
    const { skills } = knows()
    return skills === undefined ? [] : skillChoices(query, names, readers, skills, order)
  }

  let rows: { readonly of: string; readonly order: Picks; readonly knows: Knows; readonly doc: Node | undefined; readonly found: readonly Choice[] } | undefined
  /** The rows of the open list, worked out once for each letter. */
  const rowsOf = ({ trigger, query, order }: List): readonly Choice[] => {
    const of = trigger + query
    const doc = trigger === '/' ? editor().state.doc : undefined
    if (rows?.of !== of || rows.order !== order || rows.knows !== knows() || rows.doc !== doc) rows = { of, order, knows: knows(), doc, found: choicesOf(trigger, query, editor().state.doc, order) }
    return rows.found
  }

  const pick = (choice: Choice): void => {
    const list = listIn(editor().state)
    if (list === null) return
    const { kind, id: named, written } = choice
    const shown = content.labelOf({ kind, id: named }, written)
    const { head } = editor().state.selection
    const held = ownLetters.getState(editor().state)
    const own = held?.from === list.range.from && held.to >= head ? held : undefined
    const rest = restOfName(shown, editor().state.doc.textBetween(list.range.from + 1, head), plainText(editor().state.doc.resolve(head).nodeAfter))
    const to = own?.isWhole === true ? own.to : Math.min(head + rest, own?.to ?? Infinity)
    const attrs: TagAttrs = { kind, id: named, written, label: shown }
    onPick(attrs)
    editor()
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const mark = state.schema.marks['tag']!.create(attrs)
        placeAsWord(tr, list.range.from, to, state.schema.text(shown, mark.addToSet(tr.doc.resolve(to).marks())))
        return true
      })
      .run()
  }
  const point = (row: number): void => editor().view.dispatch(editor().state.tr.setMeta(listKey, row))

  const list = new Plugin<OpenList>({
    key: listKey,
    state: {
      init: () => null,
      apply: (tr, held, _before, after) => {
        const open = openIn(after)
        if (open === undefined) return null
        const of = open.trigger + open.query
        const row: unknown = tr.getMeta(listKey)
        if (typeof row === 'number' && held !== null) return { ...held, picked: row }
        return held?.of === of ? held : { of, order: held?.order ?? knows().picks, picked: 0 }
      },
    },
  })

  const extension = Extension.create({
    name: 'suggestions',
    addProseMirrorPlugins() {
      const suggestions = triggers.map((trigger) =>
        Suggestion<Choice, Choice>({
          editor: this.editor,
          char: trigger,
          findSuggestionMatch: ({ $position }) => {
            if (tagsNobody($position)) return null
            const choices = (query: string) => choicesOf(trigger, query, $position.doc, knows().picks)
            const isNamed = (query: string) => (trigger === '@' ? startsName(query, knows().known) : choices(query).some((choice) => choice.label.slice(1).toLowerCase().startsWith(query.toLowerCase())))
            const typed = typedAt(plainText($position.nodeBefore), plainText($position.nodeAfter), trigger, (query) => choices(query).length > 0, isNamed)
            return typed === undefined ? null : { range: { from: $position.pos + typed.start, to: $position.pos + typed.end }, query: typed.query, text: trigger + typed.query }
          },
          shouldResetDismissed: ({ transaction }) => transaction.selectionSet && !transaction.docChanged,
          pluginKey: suggestionKeys[trigger],
          dismissOnOutsideClick: false,
        }),
      )
      return [...suggestions, list]
    },
  })

  return { extension, rowsOf, pick, point }
}

export type Suggestions = ReturnType<typeof suggestionsOf>
