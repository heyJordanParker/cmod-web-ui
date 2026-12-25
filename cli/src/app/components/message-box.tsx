import { agentIn } from '../../shared/direct.js'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Extension, InputRule, markInputRule, type ChainedCommands, type Editor, type JSONContent, type Range } from '@tiptap/core'
import { Heading } from '@tiptap/extension-heading'
import { Bold, starInputRegex } from '@tiptap/extension-bold'
import { Italic, starInputRegex as italicStarInputRegex } from '@tiptap/extension-italic'
import { closeHistory } from '@tiptap/pm/history'
import { PluginKey } from '@tiptap/pm/state'
import { Slice, type Node, type ResolvedPos } from '@tiptap/pm/model'
import { EditorContent, useEditor } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { Suggestion, type SuggestionProps } from '@tiptap/suggestion'
import { Bot, FolderGit2, Hash, MessageSquareText, SquareSlash, Tag as TagIcon, User } from 'lucide-react'
import { useDeferredValue, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { choicesFor, matchIn, startsName, type Choice, type Known } from '../../shared/known.js'
import { nameOf, partsOf, refsIn, type Part, type Tag, type TagKind } from '../../shared/mentions.js'
import { hashtagChoices, labelsByWord } from '../../shared/labels.js'
import type { Picks } from '../../shared/picks.js'
import { skillChoices, type Audience } from '../../shared/skills.js'
import { restOfName, typedAt, type Trigger } from '../../shared/typed.js'
import { copiedText, pastedText } from '../lib/clipboard.js'
import { docOf, isLinkable, writtenIn } from '../lib/draft.js'
import { leaveBlock } from '../lib/leave-block.js'
import { LinkMark } from '../lib/named-link.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { ownLetters, tagOf, tagsIn, TagMark, typedIn, typedTags, type TagAttrs } from '../lib/tag.js'
import { tagWords } from '../lib/tag-words.js'
import { titleOf } from '../lib/text.js'
import { AgentTile } from './agent-look.js'
import { isMac } from './command-menu.js'
import { aroundPlaces } from '../../shared/attachments.js'
import { cn } from '../lib/utils.js'
import type { Attachments } from './attach.js'
import { BlockKeys, canLink, FormatBar } from './format-bar.js'
import { AttachmentNode } from './pill.js'
import { useDirectory, useMentionables } from './mention.js'
import { Quote } from './quote.js'
import { useSkillsIn, useSkillsOf } from './skill.js'

const icons: Readonly<Record<TagKind, ReactNode>> = {
  agent: <Bot className="size-4" />,
  project: <FolderGit2 className="size-4" />,
  channel: <Hash className="size-4" />,
  thread: <MessageSquareText className="size-4" />,
  time: null,
  person: <User className="size-4" />,
  skill: <SquareSlash className="size-4" />,
  label: <TagIcon className="size-4" />,
}

type Titled = Parameters<typeof titleOf>

/** A thread's title, made once for each version of its post and for the names in use, because every session's news comes with the same ones. */
const titles = new WeakMap<object, { readonly named: string; readonly title: string }>()

function titleIn(message: { readonly text: string; readonly references?: Titled[2] }, sessions: Titled[1], named: string): string {
  const kept = titles.get(message)
  if (kept?.named === named) return kept.title
  const title = titleOf(message.text, sessions, message.references)
  titles.set(message, { named, title })
  return title
}

function useKnown(): Known {
  const names = useDirectory()
  const sessions = useMentionables()
  const channels = useQuery(queries.channels()).data
  const threads = useQuery(queries.threads([], [])).data
  const named = useMemo(() => JSON.stringify(sessions.map(({ id, agent, title }) => [id, agent, title])), [sessions])
  return useMemo(
    () => ({
      names,
      sessions,
      channels: (channels ?? []).flatMap((each) => (agentIn(each.channel) === undefined ? [each.channel] : [])),
      threads: (threads?.threads ?? []).map((each) => ({ id: each.message.id, channel: each.message.channel, title: titleIn(each.message, sessions, named), at: (each.last ?? each.message).createdAt, stage: each.message.labels['stage'] })),
    }),
    [names, sessions, named, channels, threads],
  )
}

/** The name each tag shows, opened by what opens its list, so an edited one is a typed name. A thread shows its title once it is known. */
function useLabels(text: string, { names, sessions, threads }: Known): (tag: Tag, written: string) => string {
  const ids = [...new Set(refsIn(text).flatMap((ref) => (ref.kind === 'thread' ? [ref.id] : [])))]
  const posts = useQueries({ queries: ids.map((id) => queries.post(id)) })
  return ({ kind, id }, written) => {
    if (kind === 'agent' || kind === 'person') return `@${names.find((each) => each.id === id)?.name ?? nameOf(id, sessions)}`
    if (kind === 'channel') return `@${id}`
    if (kind === 'project') return `@${id.split('/').at(-1) || id}`
    if (kind !== 'thread') return written
    const post = posts[ids.indexOf(id)]?.data?.post
    const title = (threads.find((each) => each.id === id)?.title ?? (post === undefined ? '' : titleOf(post.text, sessions, post.references))).trim()
    return `@${title === '' ? id : title}`
  }
}

type Menu = { readonly trigger: Trigger; readonly query: string; readonly pick: (choice: Choice) => void }

type Live = {
  readonly parse: (text: string, pasted?: { readonly around: string }) => JSONContent
  readonly typedPartsOf: (text: string) => readonly Part[]
  readonly labelOf: (tag: Tag, written: string) => string
  readonly startsName: (typed: string) => boolean
  readonly choicesOf: (trigger: Trigger, query: string) => readonly Choice[]
  readonly onMenu: (menu: Menu | null) => void
  readonly onMenuKey: (key: string) => boolean
}

/** Puts a name's chip where it was typed, and the caret right after it. */
const putTag = (chain: ChainedCommands, range: Range, attrs: TagAttrs): void => {
  countPick(attrs)
  chain
    .focus()
    .command(({ tr, state }) => {
      const mark = state.schema.marks['tag']!.create(attrs)
      tr.replaceWith(range.from, range.to, state.schema.text(attrs.label, mark.addToSet(tr.doc.resolve(range.to).marks())))
      return true
    })
    .run()
}

const plainText = (node: Node | null) => (node?.isText && tagOf(node) === undefined ? (node.text ?? '') : '')

/** A name in code or in a quote tags nobody. */
const tagsNobody = (at: ResolvedPos) => at.parent.type.spec.code === true || at.marks().some((mark) => mark.type.name === 'code') || at.node(1)?.type.name === 'blockquote'

const typedNames = (live: { readonly current: Live }) => Extension.create({ name: 'typedNames', addProseMirrorPlugins: () => [typedTags((text) => live.current.typedPartsOf(text)), tagWords((doc) => [...tagsIn(doc).map(({ from, text }) => ({ from, to: from + text.length })), ...typedIn(doc, (text) => live.current.typedPartsOf(text))])] })

const suggestions = (live: { readonly current: Live }) =>
  Extension.create({
    name: 'tagSuggestions',
    addProseMirrorPlugins() {
      return (['@', '/', '#'] as const).map((trigger) => {
        const show = ({ query, command }: SuggestionProps<Choice, Choice>) => live.current.onMenu({ trigger, query, pick: command })
        return Suggestion<Choice, Choice>({
          editor: this.editor,
          char: trigger,
          findSuggestionMatch: ({ $position }) => {
            if (tagsNobody($position)) return null
            const isNamed = (query: string) =>
              trigger === '@' ? live.current.startsName(query) : live.current.choicesOf(trigger, query).some((choice) => choice.label.replace(/^[/#]/, '').toLowerCase().startsWith(query.toLowerCase()))
            const typed = typedAt(plainText($position.nodeBefore), plainText($position.nodeAfter), trigger, (query) => live.current.choicesOf(trigger, query).length > 0, isNamed)
            return typed === undefined ? null : { range: { from: $position.pos + typed.start, to: $position.pos + typed.end }, query: typed.query, text: trigger + typed.query }
          },
          shouldResetDismissed: ({ transaction }) => transaction.selectionSet && !transaction.docChanged,
          pluginKey: new PluginKey(`suggest${trigger}`),
          dismissOnOutsideClick: false,
          command: ({ editor, range, props: { kind, id, written } }) => {
            const label = live.current.labelOf({ kind, id }, written)
            const { head } = editor.state.selection
            const held = ownLetters.getState(editor.state)
            const own = held?.from === range.from && held.to >= head ? held : undefined
            const rest = restOfName(label, editor.state.doc.textBetween(range.from + 1, head), plainText(editor.state.doc.resolve(head).nodeAfter))
            const to = own?.isWhole === true ? own.to : Math.min(head + rest, own?.to ?? Infinity)
            putTag(editor.chain(), { from: range.from, to }, { kind, id, written, label })
          },
          render: () => ({ onStart: show, onUpdate: show, onExit: () => live.current.onMenu(null), onKeyDown: ({ event }) => live.current.onMenuKey(event.key) }),
        })
      })
    },
  })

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

export function Underlined({ label, query }: { readonly label: string; readonly query: string }) {
  const range = matchIn(label, query)
  if (range === undefined) return <>{label}</>
  return (
    <>
      {label.slice(0, range[0])}
      <span className="underline decoration-muted-foreground/70 underline-offset-2">{label.slice(...range)}</span>
      {label.slice(range[1])}
    </>
  )
}

const edge = 8
const gap = 6
/** Three suggestions, the least a list above the box shows. */
const least = 144

/** The list stands above the whole box, so it covers none of the text, with the first choice at its bottom. A box too near the top has it underneath, in the same order. */
function SuggestionList({ id, editor, isOpen, query, choices, picked, onPick, onHover }: { readonly id: string; readonly editor: Editor; readonly isOpen: boolean; readonly query: string; readonly choices: readonly Choice[]; readonly picked: number; readonly onPick: (choice: Choice) => void; readonly onHover: (index: number) => void }) {
  const shell = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const element = shell.current
    const box = editor.view.dom.closest('[data-message-card]')
    if (!isOpen || element === null || box === null) return
    const place = () => {
      const card = box.getBoundingClientRect()
      const view = window.visualViewport
      const [top, tall] = [view?.offsetTop ?? 0, view?.height ?? innerHeight]
      const frame = element.offsetHeight - (list.current?.parentElement?.offsetHeight ?? 0)
      const above = card.top - top - parseFloat(getComputedStyle(element).scrollMarginTop) - gap - edge - frame
      const below = top + tall - card.bottom - gap - edge - frame
      const wanted = list.current?.scrollHeight ?? 0
      const isUnder = above < Math.min(wanted, least) && below > above
      element.style.width = `${card.width}px`
      element.style.setProperty('--most', `${Math.min(384, isUnder ? below : above)}px`)
      element.style.translate = isUnder ? `${card.left}px ${card.bottom + gap}px` : `${card.left}px calc(${card.top - gap}px - 100%)`
      setHeight(wanted)
    }
    place()
    const resized = new ResizeObserver(() => {
      editor.commands.scrollIntoView()
      place()
    })
    resized.observe(box)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    window.addEventListener('scroll', place, true)
    return () => {
      resized.disconnect()
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [editor, isOpen, query, choices])
  useEffect(() => {
    if (isOpen) list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [isOpen, picked, choices])
  const groups = [...new Set(choices.map((choice) => choice.group))].map((group) => ({ group, rows: choices.flatMap((choice, index) => (choice.group === group ? [{ choice, index }] : [])) }))
  return createPortal(
    <div ref={shell} data-open={isOpen} className="suggestion-list" aria-hidden={!isOpen}>
      <div className="suggestion-list-card">
        <div className="suggestion-list-clip" style={{ height }}>
          <div ref={list} id={id} role="listbox" aria-label="Suggestions" className="suggestion-list-rows">
            {groups.map(({ group, rows }) => (
              <div key={group} role="group" aria-label={group} className="suggestion-list-group">
                <div aria-hidden className="suggestion-list-heading px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground/80">
                  {group}
                </div>
                {rows.map(({ choice, index }) => (
                  <div key={`${choice.kind}:${choice.id}`} role="presentation" className="suggestion-list-row" style={{ '--i': Math.min(index, 6) } as React.CSSProperties}>
                    <div
                      id={`${id}-${index}`}
                      role="option"
                      data-kind={choice.kind}
                      aria-selected={index === picked}
                      onPointerDown={(event) => event.preventDefault()}
                      onPointerMove={() => index !== picked && onHover(index)}
                      onClick={() => onPick(choice)}
                      className={cn('flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-colors duration-100', index === picked && 'bg-accent')}
                    >
                      <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground/8 text-foreground/75">
                        {choice.kind === 'agent' ? <AgentTile id={choice.id} size="small" className="size-7" /> : icons[choice.kind]}
                        {choice.isWorking === true && <span aria-label="Working" className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-popover bg-working" />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          <Underlined label={choice.label} query={query} />
                        </span>
                        {choice.detail !== '' && <span className="truncate text-xs text-muted-foreground">{choice.detail}</span>}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function MessageBox({ value, onChange, placeholder, audience, id, className, isFocusedFirst = false, attached }: { readonly value: string; readonly onChange: (value: string) => void; readonly placeholder: string; readonly audience: Audience; readonly id?: string; readonly className?: string; readonly isFocusedFirst?: boolean; readonly attached?: Attachments }) {
  const known = useKnown()
  const listId = useId()
  const [menu, setMenu] = useState<Menu | null>(null)
  const [shown, setShown] = useState<Menu | null>(null)
  const [chosen, setChosen] = useState(0)
  const [isFocused, setFocused] = useState(false)
  const [isLinking, setLinking] = useState(false)
  const isTouch = matchMedia('(pointer: coarse)').matches
  const { names, readers, skills } = useSkillsOf(value, audience)
  const skillsIn = useSkillsIn(audience)
  const picks = useQuery(queries.picks()).data
  const order = useRef<Picks>({})
  if (menu === null) order.current = picks ?? {}
  /** A hashtag labels a post on the Board, so a prompt to a session has none. */
  const hashtags = audience.session === undefined && audience.place === undefined ? labelsByWord : undefined
  const choicesOf = (trigger: Trigger, query: string): readonly Choice[] => {
    if (trigger === '@') return choicesFor(query, known, new Date(), order.current)
    if (trigger === '#') return hashtags === undefined ? [] : hashtagChoices(query, order.current)
    return skills === undefined ? [] : skillChoices(query, names, readers, skills, order.current)
  }
  /** The list is drawn after the letter that changed it, so no letter waits for it. */
  const listed = useDeferredValue(shown)
  const choices = useMemo(() => (listed === null ? [] : choicesOf(listed.trigger, listed.query)), [listed, known, names, readers, skills])
  const isOpen = menu !== null && isFocused && choices.length > 0
  const picked = Math.min(chosen, Math.max(choices.length - 1, 0))
  const written = useRef(value)
  const labelOf = useLabels(value, known)

  const live = useRef<Live>(null as unknown as Live)
  const parse = (text: string, pasted?: { readonly around: string }): JSONContent => {
    const named = skillsIn(pasted?.around ?? text)
    const people = pasted === undefined ? [] : known.names
    return docOf(text, (line) =>
      aroundPlaces(line).flatMap((piece): JSONContent[] => typeof piece !== 'string' ? [{ type: 'attachment', attrs: piece }] : partsOf(piece, people, named, hashtags).map((part) => (part.tag === undefined ? { type: 'text', text: part.text } : { type: 'text', text: labelOf(part.tag, part.text), marks: [{ type: 'tag', attrs: { ...part.tag, written: part.text, label: labelOf(part.tag, part.text) } }] }))),
    )
  }
  live.current = {
    parse,
    typedPartsOf: (text) => partsOf(text, known.names, names, hashtags),
    labelOf,
    startsName: (typed) => startsName(typed, known),
    choicesOf,
    onMenu: (next) => {
      setMenu(next)
      if (next === null) return
      setShown(next)
      setChosen(0)
    },
    onMenuKey: (key) => {
      if (!isOpen) return false
      if (key === 'ArrowDown' || key === 'ArrowUp') setChosen((picked + (key === 'ArrowUp' ? 1 : choices.length - 1)) % choices.length)
      else if (key === 'Enter' || key === 'Tab') return pickNow()
      else return false
      return true
    },
  }
  /** Return takes the row of what is typed by now, also when the list still shows the letter before. */
  const pickNow = (): boolean => {
    const current = menu === listed ? choices : choicesOf(menu!.trigger, menu!.query)
    const row = menu === listed ? current[picked] : current[0]
    if (row === undefined) return (isListOpen.current = false)
    menu!.pick(row)
    return true
  }
  const isNewLine = useRef(false)
  const isListOpen = useRef(false)
  isListOpen.current = isOpen
  const change = useRef(onChange)
  change.current = onChange

  /** The text is read into blocks once, as the box opens. From then on the editor holds it. */
  const [first] = useState(() => parse(value))
  const editorNow = useRef<Editor>(null)
  const editor = useEditor({
    extensions: useMemo(() => [Styling, BlockKeys, LineHeading, LinkMark, StarBold, StarItalic, Quote, QuoteOut, LeaveBlock, AttachmentNode, TagMark, typedNames(live), suggestions(live)], []),
    content: first,
    autofocus: isFocusedFirst ? 'end' : false,
    enablePasteRules: false,
    editorProps: {
      attributes: {
        ...(id === undefined ? {} : { id }),
        role: 'combobox',
        'aria-multiline': 'true',
        'aria-label': placeholder,
        'aria-autocomplete': 'list',
        'aria-expanded': String(isOpen),
        'aria-controls': listId,
        ...(isOpen ? { 'aria-activedescendant': `${listId}-${picked}` } : {}),
        class: cn('message-box max-h-72 min-h-12 overflow-y-auto px-1.5', className),
      },
      handleKeyDown: (view, event) => {
        if (event.key === 'k' && (isMac ? event.metaKey : event.ctrlKey) && canLink(editorNow.current!)) {
          event.preventDefault()
          event.stopPropagation()
          setLinking(true)
          return true
        }
        if (event.key !== 'Enter' || event.isComposing) return false
        if (isNewLine.current) return false
        if (event.shiftKey) {
          isNewLine.current = true
          view.someProp('handleKeyDown', (press) => press(view, new KeyboardEvent('keydown', { key: 'Enter' })))
          isNewLine.current = false
          return true
        }
        const isNext = event.metaKey || event.ctrlKey
        if (isListOpen.current || (!isNext && matchMedia('(pointer: coarse)').matches)) return false
        view.dom.closest('form')?.requestSubmit()
        return true
      },
      clipboardTextSerializer: copiedText,
      handlePaste: (view, event) => {
        const { $from } = view.state.selection
        const isCode = $from.parent.type.spec.code === true
        const text = event.clipboardData === null ? '' : isCode ? event.clipboardData.getData('text/plain') : pastedText(event.clipboardData, view.state.schema)
        if (text === '') return false
        if (isCode) return view.pasteText(text)
        const { from, to, empty, $to } = view.state.selection
        if (!empty && $from.sameParent($to) && isLinkable(text.trim())) {
          view.dispatch(view.state.tr.addMark(from, to, view.state.schema.marks['link']!.create({ href: text.trim() })))
          return true
        }
        const { content } = view.state.schema.nodeFromJSON(live.current.parse(text, { around: `${written.current} ${text}` }))
        const isInList = $from.depth > 1 && $from.parentOffset === 0 && content.childCount === 1 && /List$/.test(content.firstChild!.type.name)
        const slice = isInList ? Slice.maxOpen(content) : new Slice(content, Number(content.firstChild!.isTextblock), Number(content.lastChild!.isTextblock))
        // Lines put above the cursor's own leave it at the same place of the page, and Chrome then types into the line above. Taking the cursor out makes the editor put it there anew.
        view.dom.ownerDocument.getSelection()?.removeAllRanges()
        view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView())
        return true
      },
    },
    onUpdate: ({ editor: changed }) => {
      const next = writtenIn(changed.state.doc)
      // A chip that takes its new name changes what is drawn, and nobody wrote that.
      if (next === written.current) return
      written.current = next
      change.current(written.current)
    },
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  })

  editorNow.current = editor

  useImperativeHandle(attached?.box, () => ({
    put: (files, at) => {
      const { state, view } = editor
      const point = at === undefined ? undefined : view.posAtCoords(at)?.pos
      const [from, to] = point === undefined ? [state.selection.from, state.selection.to] : [point, point]
      const tr = closeHistory(state.tr)
      tr.replaceWith(from, to, files.map(({ id, name }) => state.schema.nodes['attachment']!.create({ id, name })))
      view.dispatch(tr.scrollIntoView())
      view.focus()
    },
    takeOut: (id) => {
      const tr = closeHistory(editor.state.tr)
      const gone: { readonly from: number; readonly to: number }[] = []
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'attachment' && node.attrs['id'] === id) gone.push({ from: pos, to: pos + node.nodeSize })
      })
      for (const { from, to } of gone.toReversed()) tr.delete(from, to)
      editor.view.dispatch(tr)
      editor.view.focus()
    },
  }), [editor])

  useEffect(() => {
    if (value === written.current) return
    written.current = value
    editor.commands.setContent(live.current.parse(value), { emitUpdate: false })
    if (editor.isFocused) editor.commands.focus('end')
  }, [editor, value])

  useEffect(() => {
    if (names.size > 0 && !editor.isFocused) editor.commands.setContent(live.current.parse(written.current), { emitUpdate: false })
  }, [editor, names])

  useEffect(() => editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false)), [editor, names, known.names])

  useEffect(() => {
    const { tr, schema } = editor.state
    for (const { from, text, mark } of tagsIn(editor.state.doc).toReversed()) {
      const attrs = mark.attrs as TagAttrs
      const label = labelOf(attrs, attrs.written)
      if (label !== attrs.label) tr.replaceWith(from, from + text.length, schema.text(label, [mark.type.create({ ...attrs, label })]))
    }
    if (tr.docChanged) editor.view.dispatch(tr.setMeta('addToHistory', false))
  })

  return (
    <div className="relative" data-message-box>
      {value === '' && (
        <span aria-hidden className="message-box pointer-events-none absolute inset-x-0 top-0 truncate px-1.5 text-muted-foreground/70">
          {placeholder}
        </span>
      )}
      <EditorContent editor={editor} />
      {(isFocused || isLinking || (isTouch && value !== '')) && <FormatBar editor={editor} isTouch={isTouch} isLinking={isLinking} setLinking={setLinking} />}
      <SuggestionList id={listId} editor={editor} isOpen={isOpen} query={listed?.query ?? ''} choices={choices} picked={picked} onPick={(choice) => menu?.pick(choice)} onHover={setChosen} />
      <span className="sr-only" aria-live="polite">
        {isOpen ? `${choices.length} found. Up and down move, Enter picks.` : ''}
      </span>
    </div>
  )
}
