import { Editor, Extension, InputRule, markInputRule, type AnyExtension, type JSONContent, type Range } from '@tiptap/core'
import { Bold, starInputRegex } from '@tiptap/extension-bold'
import { Heading } from '@tiptap/extension-heading'
import { Italic, starInputRegex as italicStarInputRegex } from '@tiptap/extension-italic'
import { closeHistory } from '@tiptap/pm/history'
import { Slice, type Node, type ResolvedPos } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { StarterKit } from '@tiptap/starter-kit'
import { Suggestion } from '@tiptap/suggestion'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { nextAt, stepOf } from '../../shared/row-step.js'
import { aroundPlaces, type Placed } from '../../shared/attachments.js'
import { choicesFor, startsName, type Choice, type Known } from '../../shared/known.js'
import { hashtagChoices, labelsByWord } from '../../shared/labels.js'
import { nameOf, partsOf, type Mentionable, type Part, type Tag } from '../../shared/mentions.js'
import type { Picks } from '../../shared/picks.js'
import { readersOf, skillChoices, skillsFor, type Audience, type Reader, type Skills } from '../../shared/skills.js'
import { restOfName, typedAt, type Trigger } from '../../shared/typed.js'
import { copiedText, pastedText } from './clipboard.js'
import { docOf, isLinkable, writtenIn } from './draft.js'
import { leaveBlock } from './leave-block.js'
import { LinkMark } from './named-link.js'
import { reads } from './reading.js'
import { ownLetters, TagMark, tagOf, tagsIn, typedIn, type TagAttrs } from './tag.js'
import { tagWords } from './tag-words.js'

/** Everything a box knows besides its text. A new object comes in when any of it changes. */
export type Knows = {
  readonly known: Known
  readonly skills: Skills | undefined
  readonly workers: Parameters<typeof readersOf>[3]
  readonly audience: Audience
  /** The titles of threads the list of threads does not hold, by their id. */
  readonly titles: ReadonlyMap<string, string>
  readonly picks: Picks
}

/** The open list: what opened it, what was typed after that, and the picked row. */
export type List = { readonly trigger: Trigger; readonly query: string; readonly range: Range; readonly order: Picks; readonly picked: number }

/** What is drawn around the text of a box. */
export type Look = { readonly isEmpty: boolean; readonly isFocused: boolean; readonly isLinking: boolean; readonly list: List | null }

export type Box = {
  readonly editor: Editor
  readonly look: StoreApi<Look>
  /** Takes in names, Skills, and picks that changed. */
  readonly know: (knows: Knows) => void
  /** Takes in a text that was written somewhere else. `isOwn` says the person did it in this page, as with a quote, so they can undo it and go on under it. */
  readonly enter: (text: string, isOwn: boolean) => void
  readonly rowsOf: (list: List) => readonly Choice[]
  readonly pick: (choice: Choice) => void
  readonly point: (row: number) => void
  readonly link: (isLinking: boolean) => void
  readonly put: (files: readonly Placed[], at?: { readonly left: number; readonly top: number }) => void
  readonly takeOut: (id: string) => void
  readonly close: () => void
}

type BoxOptions = {
  readonly text: string
  readonly knows: Knows
  readonly label: string
  readonly id?: string | undefined
  readonly className: string
  readonly isFocusedFirst: boolean
  /** What the box draws with components, such as a file's pill. */
  readonly drawn: readonly AnyExtension[]
  readonly canLink: (editor: Editor) => boolean
  readonly onWrite: (text: string) => void
  readonly onPick: (tag: Tag) => void
  /** An error in the box's own code. The box is closed, and `text` is what stood in it. */
  readonly onFail: (error: unknown, text: string, wasFocused: boolean) => void
}

/** Whether a person wrote nothing over a message they forward. */
const isBlank = (text: string) => text === '' || /^\n+> <cite>[^\n]*<\/cite>\n*$/.test(text)

/** The message a copied link opens. */
const postLinked = (text: string): string | undefined => {
  const named = /^@(th_[a-z0-9]+(?:-[a-z0-9]+)?)$/.exec(text)?.[1]
  if (named !== undefined || !/^https?:\/\/\S+$/.test(text)) return named
  const { searchParams } = new URL(text)
  return searchParams.get('at') ?? searchParams.get('thread') ?? undefined
}

type Change = { readonly from: number; readonly to: number; readonly text: string }

/** The one part of a text that another version of it changes. */
const changeIn = (before: string, after: string): Change => {
  const most = Math.min(before.length, after.length)
  const differs = (sign: number) => before.slice(0, most).split('').findIndex((_, at) => (sign === 1 ? before[at] !== after[at] : before.at(-1 - at) !== after.at(-1 - at)))
  const start = differs(1) === -1 ? most : differs(1)
  const end = Math.min(differs(-1) === -1 ? most : differs(-1), most - start)
  return { from: start, to: before.length - end, text: after.slice(start, after.length - end) }
}

/** A text with what two writers changed in it since. Where both changed one place, the words of both stay, each on a line of its own. */
export const withBoth = (base: string, one: string, other: string): string => {
  if (one === base || one === other) return other
  if (other === base) return one
  const [first, last] = [changeIn(base, one), changeIn(base, other)].sort((a, b) => a.from - b.from || a.to - b.to) as [Change, Change]
  const isApart = first.to <= last.from && first.from !== last.from
  if (isApart) return base.slice(0, first.from) + first.text + base.slice(first.to, last.from) + last.text + base.slice(last.to)
  const line = first.text === '' || last.text === '' || first.text.endsWith('\n') ? '' : '\n'
  return base.slice(0, first.from) + first.text + line + last.text + base.slice(Math.max(first.to, last.to))
}

const triggers = ['@', '/', '#'] as const
const suggestionKeys: Readonly<Record<Trigger, PluginKey>> = { '@': new PluginKey('suggest@'), '/': new PluginKey('suggest/'), '#': new PluginKey('suggest#') }

type OpenList = { readonly of: string; readonly order: Picks; readonly picked: number } | null
const listKey = new PluginKey<OpenList>('list')
const namesKey = new PluginKey<DecorationSet>('names')

const plainText = (node: Node | null) => (node?.isText && tagOf(node) === undefined ? (node.text ?? '') : '')

/** A name in code or in a quote tags nobody. */
const tagsNobody = (at: ResolvedPos) => at.parent.type.spec.code === true || at.marks().some((mark) => mark.type.name === 'code') || at.node(1)?.type.name === 'blockquote'

/** What the box draws itself. Everything else a post can hold stays the Markdown it is written as. */
const Styling = StarterKit.configure({ heading: false, horizontalRule: false, hardBreak: false, link: false, underline: false, dropcursor: false, gapcursor: false, trailingNode: false, bold: false, italic: false })

/** Backspace at the start of the line under a quote takes the quote out whole. */
const QuoteOut = Extension.create({
  name: 'quoteOut',
  addKeyboardShortcuts: () => ({
    Backspace: ({ editor }) => {
      const { empty, $from } = editor.state.selection
      if (!empty || $from.parentOffset > 0 || $from.depth !== 1) return false
      const at = $from.before()
      const above = editor.state.doc.resolve(at).nodeBefore
      return above?.type.name === 'blockquote' && editor.commands.deleteRange({ from: at - above.nodeSize, to: at })
    },
  }),
})

/** It goes before what a list, a quote, and code do on Backspace, so all of them are left the same way. */
const LeaveBlock = Extension.create({
  name: 'leaveBlock',
  priority: 1000,
  addKeyboardShortcuts: () => ({ Backspace: ({ editor }) => leaveBlock(editor.state, editor.view.dispatch) }),
})

/** A sign and a space open a heading on a line of its own. In a list or a quote they stay text, as a message can't say it there. Backspace at its start makes it plain again. */
const LineHeading = Heading.extend({
  addKeyboardShortcuts: () => ({
    Backspace: ({ editor }) => editor.state.selection.empty && editor.state.selection.$from.parentOffset === 0 && editor.isActive('heading') && editor.commands.setParagraph(),
  }),
  addInputRules() {
    return [
      new InputRule({
        find: /^(#{1,6}) $/,
        handler: ({ state, range, match, chain }) => {
          const { parent, depth } = state.doc.resolve(range.from)
          if (parent.type.name !== 'paragraph' || depth !== 1) return null
          chain().deleteRange(range).setNode('heading', { level: match[1]!.length }).run()
          return undefined
        },
      }),
    ]
  },
})
const StarBold = Bold.extend({ addInputRules() { return [markInputRule({ find: starInputRegex, type: this.type })] } })
const StarItalic = Italic.extend({ addInputRules() { return [markInputRule({ find: italicStarInputRegex, type: this.type })] } })

const noSkills: { readonly names: ReadonlyMap<string, readonly Reader[]>; readonly readers: readonly Reader[] } = { names: new Map(), readers: [] }

const isMac = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '')

/** Opens a box on a text. From then on its editor alone holds the text, and React draws none of it. */
export function openBox({ text: first, knows: given, label, id, className, isFocusedFirst, drawn, canLink, onWrite, onPick, onFail }: BoxOptions): Box {
  /** Made at the end, once everything it works with is. */
  let editor: Editor
  let keys: Plugin
  let knows = given
  /** The text as the draft has it, so a change from outside is told from the box's own. */
  let stored = first
  let tried: Node | undefined
  let isClosed = false
  const listening = new AbortController()

  const texts = new WeakMap<Node, string>()
  const textOf = (doc: Node): string => {
    const known = texts.get(doc)
    if (known !== undefined) return known
    const text = writtenIn(doc)
    texts.set(doc, text)
    return text
  }

  /** The Skills the readers of a text can run. A text with no slash reads none. */
  const skillsIn = (text: string) => {
    const { skills, audience, workers, known } = knows
    if (skills === undefined || !text.includes('/')) return noSkills
    const readers = readersOf(text, audience, skills, workers, known.names)
    return { names: skillsFor(readers, audience, skills), readers }
  }
  let skillsNow: { readonly text: string; readonly knows: Knows; readonly found: ReturnType<typeof skillsIn> } | undefined
  const skillsHere = (doc: Node) => {
    const text = textOf(doc)
    if (skillsNow?.text !== text || skillsNow.knows !== knows) skillsNow = { text, knows, found: skillsIn(text) }
    return skillsNow.found
  }

  /** A hashtag labels a post on the Board, so a prompt to a session has none. */
  const hashtagsNow = () => (knows.audience.session === undefined && knows.audience.place === undefined ? labelsByWord : undefined)

  /** The name each tag shows, opened by what opens its list, so an edited one is a typed name. A thread shows its title once it is known. */
  const labelOf = ({ kind, id: named }: Tag, written: string): string => {
    const { names, sessions, threads } = knows.known
    if (kind === 'agent' || kind === 'person') return `@${names.find((each) => each.id === named)?.name ?? nameOf(named, sessions as readonly Mentionable[])}`
    if (kind === 'channel') return `@${named}`
    if (kind === 'project') return `@${named.split('/').at(-1) || named}`
    if (kind !== 'thread') return written
    const title = (threads.find((each) => each.id === named)?.title ?? knows.titles.get(named) ?? '').trim()
    return `@${title === '' ? named : title}`
  }

  const drawnPart = ({ text, tag }: Part): JSONContent => {
    if (tag === undefined) return { type: 'text', text }
    const shown = labelOf(tag, text)
    return { type: 'text', text: shown, marks: [{ type: 'tag', attrs: { ...tag, written: text, label: shown } }] }
  }

  /** A text as the blocks the box draws. A pasted one has its typed names as chips too. */
  const read = (text: string, pasted?: { readonly around: string }): JSONContent => {
    const { names } = skillsIn(pasted?.around ?? text)
    const people = pasted === undefined ? [] : knows.known.names
    return reads(
      text,
      () => docOf(text, (line) => aroundPlaces(line).flatMap((piece): JSONContent[] => (typeof piece !== 'string' ? [{ type: 'attachment', attrs: piece }] : partsOf(piece, people, names, hashtagsNow()).map(drawnPart)))),
      () => ({ type: 'doc', content: text.split('\n').map((line) => ({ type: 'paragraph', ...(line !== '' && { content: [{ type: 'text', text: line }] }) })) }),
    )
  }

  const choicesOf = (trigger: Trigger, query: string, doc: Node, order: Picks): readonly Choice[] => {
    if (trigger === '@') return choicesFor(query, knows.known, new Date(), order)
    if (trigger === '#') return hashtagsNow() === undefined ? [] : hashtagChoices(query, order)
    const { names, readers } = skillsHere(doc)
    return knows.skills === undefined ? [] : skillChoices(query, names, readers, knows.skills, order)
  }

  type Open = { readonly trigger: Trigger; readonly query: string; readonly range: Range }
  const openIn = (state: EditorState): Open | undefined => {
    for (const trigger of triggers) {
      const held = suggestionKeys[trigger].getState(state) as { readonly active: boolean; readonly query: string | null; readonly range: Range } | undefined
      if (held?.active === true) return { trigger, query: held.query ?? '', range: held.range }
    }
    return undefined
  }
  const listIn = (state: EditorState): List | null => {
    const open = openIn(state)
    const held = listKey.getState(state)
    return open === undefined || held == null ? null : { ...open, order: held.order, picked: held.picked }
  }

  let rows: { readonly of: string; readonly order: Picks; readonly knows: Knows; readonly doc: Node | undefined; readonly found: readonly Choice[] } | undefined
  /** The rows of the open list, worked out once for each letter. */
  const rowsOf = ({ trigger, query, order }: List): readonly Choice[] => {
    const of = trigger + query
    const doc = trigger === '/' ? editor.state.doc : undefined
    if (rows?.of !== of || rows.order !== order || rows.knows !== knows || rows.doc !== doc) rows = { of, order, knows, doc, found: choicesOf(trigger, query, editor.state.doc, order) }
    return rows.found
  }

  const look = createStore<Look>()(() => ({ isEmpty: isBlank(first), isFocused: false, isLinking: false, list: null }))
  const show = (next: Partial<Look>) => {
    const now = look.getState()
    const isSame = (Object.keys(next) as (keyof Look)[]).every((key) => now[key] === next[key])
    if (!isSame) look.setState(next)
  }
  const isSameList = (a: List | null, b: List | null) => a === b || (a !== null && b !== null && a.trigger === b.trigger && a.query === b.query && a.picked === b.picked && a.order === b.order && a.range.from === b.range.from && a.range.to === b.range.to)

  const close = () => {
    if (isClosed) return
    isClosed = true
    listening.abort()
    editor.destroy()
  }

  /** The text that stands on the screen, with the letter that failed when the box can still read it. */
  const textNow = (): string => {
    for (const doc of [tried, editor.state.doc]) {
      try {
        if (doc !== undefined) return writtenIn(doc)
      } catch {
        continue
      }
    }
    return stored
  }
  const fail = (error: unknown) => {
    if (isClosed) return
    const [text, wasFocused] = [textNow(), look.getState().isFocused]
    isClosed = true
    listening.abort()
    onFail(error, text, wasFocused)
    // The editor may be in the middle of this very letter, so it is taken down after it.
    setTimeout(() => editor.destroy())
  }
  const safely = <Given extends readonly unknown[]>(run: (...given: Given) => void) => (...given: Given): void => {
    if (isClosed) return
    try {
      run(...given)
    } catch (error) {
      fail(error)
    }
  }

  /** The event the box works on, so an error of the page's other code is not taken for the box's. */
  let isInEvent = false
  const watched = ['keydown', 'keypress', 'beforeinput', 'input', 'compositionstart', 'compositionend', 'paste', 'cut', 'copy', 'drop', 'mousedown'] as const
  const pick = (choice: Choice): void => {
    const list = listIn(editor.state)
    if (list === null) return
    const { kind, id: named, written } = choice
    const shown = labelOf({ kind, id: named }, written)
    const { head } = editor.state.selection
    const held = ownLetters.getState(editor.state)
    const own = held?.from === list.range.from && held.to >= head ? held : undefined
    const rest = restOfName(shown, editor.state.doc.textBetween(list.range.from + 1, head), plainText(editor.state.doc.resolve(head).nodeAfter))
    const to = own?.isWhole === true ? own.to : Math.min(head + rest, own?.to ?? Infinity)
    const attrs: TagAttrs = { kind, id: named, written, label: shown }
    onPick(attrs)
    editor
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const mark = state.schema.marks['tag']!.create(attrs)
        tr.replaceWith(list.range.from, to, state.schema.text(shown, mark.addToSet(tr.doc.resolve(to).marks())))
        return true
      })
      .run()
  }
  const point = (row: number): void => editor.view.dispatch(editor.state.tr.setMeta(listKey, row))

  const onKey = (view: EditorView, event: KeyboardEvent): boolean => {
    if (event.key === 'k' && (isMac ? event.metaKey : event.ctrlKey) && canLink(editor)) {
      event.preventDefault()
      event.stopPropagation()
      show({ isLinking: true })
      return true
    }
    if (event.isComposing) return false
    const list = look.getState().isFocused ? listIn(view.state) : null
    const step = stepOf(event)
    const isRowKey = step !== 0 || event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)
    const choices = list === null || !isRowKey ? [] : rowsOf(list)
    if (list !== null && choices.length > 0) {
      // The first suggestion is the lowest.
      if (step !== 0) point(nextAt(choices.length, Math.min(list.picked, choices.length - 1), step === 1 ? -1 : 1, true))
      else pick(choices[list.picked] ?? choices[0]!)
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

  const paste = (view: EditorView, event: ClipboardEvent): boolean => {
    const { $from, from, to, empty, $to } = view.state.selection
    const { schema, tr } = view.state
    const isCode = $from.parent.type.spec.code === true
    const text = event.clipboardData === null ? '' : isCode ? event.clipboardData.getData('text/plain') : pastedText(event.clipboardData, schema)
    if (text === '') return false
    if (isCode) return view.pasteText(text)
    const linked = $from.parent.content.size === 0 && $from.depth === 1 ? postLinked(text.trim()) : undefined
    if (linked !== undefined) {
      const at = $from.before()
      const after = tr.replaceWith(at, $from.after(), [schema.nodes['quote']!.create({ written: `> <cite>@${linked}</cite>` }), schema.nodes['paragraph']!.create()])
      after.setSelection(TextSelection.create(after.doc, at + 2))
      view.dispatch(after.scrollIntoView())
      return true
    }
    if (!empty && $from.sameParent($to) && isLinkable(text.trim())) {
      view.dispatch(tr.addMark(from, to, schema.marks['link']!.create({ href: text.trim() })))
      return true
    }
    const { content } = schema.nodeFromJSON(read(text, { around: `${textOf(view.state.doc)} ${text}` }))
    const isInList = $from.depth > 1 && $from.parentOffset === 0 && content.childCount === 1 && content.firstChild!.type.name.endsWith('List')
    const slice = isInList ? Slice.maxOpen(content) : new Slice(content, Number(content.firstChild!.isTextblock), Number(content.lastChild!.isTextblock))
    // Lines put above the cursor's own leave it at the same place of the page, and Chrome then types into the line above. Taking the cursor out makes the editor put it there anew.
    view.dom.ownerDocument.getSelection()?.removeAllRanges()
    view.dispatch(tr.replaceSelection(slice).scrollIntoView())
    return true
  }

  /** Puts another text in, by the one part of it that differs, so the cursor keeps its place in the rest. */
  const enterNow = (text: string, isOwn: boolean): void => {
    const { state, view } = editor
    if (text === textOf(state.doc)) return
    stored = text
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
    if (textOf(editor.state.doc) !== text) onWrite((stored = textOf(editor.state.doc)))
  }

  /** The text as the box held it when the phone's keyboard began a word, and the text that came in since. */
  let word: { readonly base: string; readonly outside: { readonly text: string; readonly isOwn: boolean } | undefined } | undefined
  const endWord = safely(() => {
    if (editor.view.composing) return
    const ended = word
    word = undefined
    if (ended?.outside !== undefined) enterNow(withBoth(ended.base, textOf(editor.state.doc), ended.outside.text), ended.outside.isOwn)
  })

  /** Draws a whole typed name as the chip its post will show. It stays text, so it is typed on and deleted as text. */
  const typedNames = (doc: Node) => typedIn(doc, (text) => partsOf(text, knows.known.names, skillsHere(doc).names, hashtagsNow()))
  const namesIn = (doc: Node): DecorationSet => DecorationSet.create(doc, typedNames(doc).map(({ from, to, tag }) => Decoration.inline(from, to, { 'data-tag': tag.kind, role: 'mark', class: 'message-tag' })))
  const words = tagWords((doc) => [...tagsIn(doc).map(({ from, text }) => ({ from, to: from + text.length })), ...typedNames(doc)])

  const names = new Plugin<DecorationSet>({
    key: namesKey,
    state: {
      init: (_, { doc }) => namesIn(doc),
      apply: (tr, drawnNames, before, after) => (tr.docChanged || tr.getMeta(namesKey) === true || before.doc !== after.doc ? namesIn(after.doc) : drawnNames),
    },
    props: { decorations: (state) => namesKey.getState(state) },
  })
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
        return held?.of === of ? held : { of, order: held?.order ?? knows.picks, picked: 0 }
      },
    },
  })

  const Lists = Extension.create({
    name: 'lists',
    addProseMirrorPlugins() {
      const suggestions = triggers.map((trigger) =>
        Suggestion<Choice, Choice>({
          editor: this.editor,
          char: trigger,
          findSuggestionMatch: ({ $position }) => {
            if (tagsNobody($position)) return null
            const choices = (query: string) => choicesOf(trigger, query, $position.doc, knows.picks)
            const isNamed = (query: string) => (trigger === '@' ? startsName(query, knows.known) : choices(query).some((choice) => choice.label.slice(1).toLowerCase().startsWith(query.toLowerCase())))
            const typed = typedAt(plainText($position.nodeBefore), plainText($position.nodeAfter), trigger, (query) => choices(query).length > 0, isNamed)
            return typed === undefined ? null : { range: { from: $position.pos + typed.start, to: $position.pos + typed.end }, query: typed.query, text: trigger + typed.query }
          },
          shouldResetDismissed: ({ transaction }) => transaction.selectionSet && !transaction.docChanged,
          pluginKey: suggestionKeys[trigger],
          dismissOnOutsideClick: false,
        }),
      )
      return [...suggestions, list, names, words]
    },
  })
  const Keys = Extension.create({ name: 'boxKeys', priority: 10_000, addProseMirrorPlugins: () => [keys] })

  editor = new Editor({
    extensions: [Keys, Styling, ...drawn, LineHeading, LinkMark, StarBold, StarItalic, QuoteOut, LeaveBlock, TagMark, Lists],
    content: read(first),
    autofocus: isFocusedFirst ? 'end' : false,
    enablePasteRules: false,
    enableContentCheck: true,
    onContentError: ({ error }) => {
      throw error
    },
    editorProps: {
      attributes: { ...(id === undefined ? {} : { id }), role: 'combobox', 'aria-multiline': 'true', 'aria-label': label, 'aria-autocomplete': 'list', 'aria-expanded': 'false', class: className },
      clipboardTextSerializer: copiedText,
      handlePaste: paste,
      handleDOMEvents: {
        compositionstart: () => {
          word = { base: textOf(editor.state.doc), outside: undefined }
          return false
        },
        compositionend: () => {
          setTimeout(endWord, 50)
          return false
        },
      },
      // Each step goes through here, so an error of the box's own code ends in it.
      ...({ dispatchTransaction: (tr: Transaction) => safely(() => {
        tried = tr.docChanged ? tr.doc : undefined
        editor['dispatchTransaction'](tr)
        tried = undefined
      })() } as object),
    },
    onTransaction: () => {
      const next = listIn(editor.state)
      const now = look.getState().list
      show({ isEmpty: isBlank(textOf(editor.state.doc)), ...(isSameList(now, next) ? {} : { list: next }) })
    },
    onUpdate: () => {
      const next = textOf(editor.state.doc)
      // A chip that takes its new name changes what is drawn, and nobody wrote that.
      if (next === stored) return
      stored = next
      onWrite(next)
    },
    onFocus: () => show({ isFocused: true }),
    onBlur: () => show({ isFocused: false }),
  })
  window.addEventListener('error', ({ error }) => isInEvent && fail(error), { signal: listening.signal })
  for (const name of watched)
    editor.view.dom.addEventListener(name, () => {
      isInEvent = true
      setTimeout(() => (isInEvent = false))
    }, { capture: true })

  return {
    editor,
    look,
    rowsOf,
    close,
    link: (isLinking) => show({ isLinking }),
    pick: safely(pick),
    point: safely(point),
    enter: safely((text: string, isOwn: boolean) => {
      if (text === stored) return
      if (word === undefined) return enterNow(text, isOwn)
      stored = text
      word = { base: word.base, outside: { text, isOwn: isOwn || word.outside?.isOwn === true } }
    }),
    know: safely((next: Knows) => {
      const hadSkills = knows.skills !== undefined
      knows = next
      const { schema, doc, tr } = editor.state
      // A Skill's name is a chip once the Skills are known, and in a text being written it is drawn as one already.
      if (!hadSkills && next.skills !== undefined && !editor.view.hasFocus() && textOf(doc).includes('/')) tr.replaceWith(0, doc.content.size, schema.nodeFromJSON(read(textOf(doc))).content)
      else
        for (const { from, text, mark } of tagsIn(doc).toReversed()) {
          const attrs = mark.attrs as TagAttrs
          const shown = labelOf(attrs, attrs.written)
          if (shown !== attrs.label) tr.replaceWith(from, from + text.length, schema.text(shown, [mark.type.create({ ...attrs, label: shown })]))
        }
      editor.view.dispatch(tr.setMeta(namesKey, true).setMeta('addToHistory', false))
    }),
    put: safely((files: readonly Placed[], at?: { readonly left: number; readonly top: number }) => {
      const { state, view } = editor
      const place = at === undefined ? undefined : view.posAtCoords(at)?.pos
      const [from, to] = place === undefined ? [state.selection.from, state.selection.to] : [place, place]
      const tr = closeHistory(state.tr)
      tr.replaceWith(from, to, files.map(({ id: file, name }) => state.schema.nodes['attachment']!.create({ id: file, name })))
      view.dispatch(tr.scrollIntoView())
      view.focus()
    }),
    takeOut: safely((file: string) => {
      const tr = closeHistory(editor.state.tr)
      const gone: Range[] = []
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'attachment' && node.attrs['id'] === file) gone.push({ from: pos, to: pos + node.nodeSize })
      })
      for (const { from, to } of gone.toReversed()) tr.delete(from, to)
      editor.view.dispatch(tr)
      editor.view.focus()
    }),
  }
}
