import { useQueries, useQuery } from '@tanstack/react-query'
import { Extension, type ChainedCommands, type Editor, type JSONContent, type Range } from '@tiptap/core'
import { Document } from '@tiptap/extension-document'
import { Paragraph } from '@tiptap/extension-paragraph'
import { Text } from '@tiptap/extension-text'
import { UndoRedo } from '@tiptap/extensions'
import { splitBlock } from '@tiptap/pm/commands'
import { PluginKey } from '@tiptap/pm/state'
import { Fragment, Slice, type Node } from '@tiptap/pm/model'
import { EditorContent, useEditor } from '@tiptap/react'
import { Suggestion, type SuggestionProps } from '@tiptap/suggestion'
import { Bot, FolderGit2, Hash, MessageSquareText, SquareSlash, Tag as TagIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { chipTitle, choicesFor, matchIn, nameOf, partsOf, plainReferences, refsIn, withLabels, type Choice, type Known, type Part, type Tag, type TagKind } from '../../shared/mentions.js'
import { hashtagChoices, labelsByWord } from '../../shared/labels.js'
import type { Picks } from '../../shared/picks.js'
import { skillChoices, type Audience } from '../../shared/skills.js'
import { endOfName, typedAt, type Trigger } from '../../shared/typed.js'
import { countPick } from '../lib/picks.js'
import { queries } from '../lib/query.js'
import { tagOf, tagsIn, TagMark, typedTags, type TagAttrs } from '../lib/tag.js'
import { titleOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { useMentionables } from './mention.js'
import { useSkillsIn, useSkillsOf } from './skill.js'

const icons: Readonly<Record<TagKind, ReactNode>> = {
  agent: <Bot className="size-4" />,
  project: <FolderGit2 className="size-4" />,
  channel: <Hash className="size-4" />,
  thread: <MessageSquareText className="size-4" />,
  time: null,
  person: null,
  skill: <SquareSlash className="size-4" />,
  label: <TagIcon className="size-4" />,
}

function useKnown(): Known {
  const sessions = useMentionables()
  const channels = useQuery(queries.channels()).data
  const threads = useQuery(queries.threads([], [])).data
  return useMemo(
    () => ({
      sessions,
      channels: (channels ?? []).map((each) => each.channel),
      threads: (threads?.threads ?? []).map((each) => ({ id: each.message.id, channel: each.message.channel, title: chipTitle(plainReferences(titleOf(each.message.text), sessions)), at: (each.last ?? each.message).createdAt, stage: each.message.labels['stage'] })),
    }),
    [sessions, channels, threads],
  )
}

/** The name each tag shows, opened by what opens its list, so an edited one is a typed name. A thread shows its title once it is known. */
function useLabels(text: string, { sessions, threads }: Known): (tag: Tag, written: string) => string {
  const ids = [...new Set(refsIn(text).flatMap((ref) => (ref.kind === 'thread' ? [ref.id] : [])))]
  const posts = useQueries({ queries: ids.map((id) => queries.post(id)) })
  return ({ kind, id }, written) => {
    if (kind === 'agent') return `@${nameOf(id, sessions)}`
    if (kind === 'channel') return `@${id}`
    if (kind === 'project') return `@${id.split('/').at(-1) || id}`
    if (kind !== 'thread') return written
    const post = posts[ids.indexOf(id)]?.data?.post
    const title = (threads.find((each) => each.id === id)?.title ?? (post === undefined ? '' : chipTitle(plainReferences(titleOf(withLabels(post.text, post.references)), sessions)))).trim()
    return `@${title === '' ? id : title}`
  }
}

type Menu = { readonly trigger: Trigger; readonly query: string; readonly pick: (choice: Choice) => void }

type Live = {
  readonly parse: (text: string, pasted?: { readonly around: string }) => JSONContent
  readonly typedPartsOf: (text: string) => readonly Part[]
  readonly labelOf: (tag: Tag, written: string) => string
  readonly choicesOf: (trigger: Trigger, query: string) => readonly Choice[]
  readonly onMenu: (menu: Menu | null) => void
  readonly onMenuKey: (key: string) => boolean
}

/** Puts a name's chip where it was typed, and the caret right after it. */
const putTag = (chain: ChainedCommands, range: Range, attrs: TagAttrs): void => {
  countPick(attrs)
  chain
    .focus()
    .insertContentAt(range, [{ type: 'text', text: attrs.label, marks: [{ type: 'tag', attrs }] }])
    .run()
}

const plainText = (node: Node | null) => (node?.isText && tagOf(node) === undefined ? (node.text ?? '') : '')

const typedNames = (live: { readonly current: Live }) => Extension.create({ name: 'typedNames', addProseMirrorPlugins: () => [typedTags((text) => live.current.typedPartsOf(text))] })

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
            const isNamed = (query: string) =>
              live.current.choicesOf(trigger, query).some((choice) => (choice.kind !== 'thread' || /\s/.test(query)) && choice.label.replace(/^[/#]/, '').toLowerCase().startsWith(query.toLowerCase()))
            const typed = typedAt(plainText($position.nodeBefore), plainText($position.nodeAfter), trigger, (query) => live.current.choicesOf(trigger, query).length > 0, isNamed)
            return typed === undefined ? null : { range: { from: $position.pos + typed.start, to: $position.pos + typed.end }, query: typed.query, text: trigger + typed.query }
          },
          shouldResetDismissed: ({ transaction }) => transaction.selectionSet && !transaction.docChanged,
          pluginKey: new PluginKey(`suggest${trigger}`),
          dismissOnOutsideClick: false,
          command: ({ editor, range, props: { kind, id, written } }) => {
            const label = live.current.labelOf({ kind, id }, written)
            const { head } = editor.state.selection
            const to = Math.max(range.to, head + endOfName(label, plainText(editor.state.doc.resolve(head).nodeAfter)))
            putTag(editor.chain(), { from: range.from, to }, { kind, id, written, label })
          },
          render: () => ({ onStart: show, onUpdate: show, onExit: () => live.current.onMenu(null), onKeyDown: ({ event }) => live.current.onMenuKey(event.key) }),
        })
      })
    },
  })

/** A whole tag is written as the message says it, and part of one as it shows. */
const WrittenText = Text.extend({
  renderText: (part) => {
    const { node, pos, range } = part as typeof part & { readonly range?: Range }
    const text = node.text ?? ''
    if (range === undefined) return text
    const [from, to] = [Math.max(range.from - pos, 0), Math.min(range.to - pos, text.length)]
    return from === 0 && to === text.length ? String(tagOf(node)?.attrs['written'] ?? text) : text.slice(from, to)
  },
})

const textOf = (editor: Editor) => editor.getText({ blockSeparator: '\n' })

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

/** The first choice stands next to the caret: on top of a list under it, and at the bottom of a list above it. */
function CaretList({ id, editor, side, isOpen, query, choices, picked, onPick, onHover }: { readonly id: string; readonly editor: Editor; readonly side: RefObject<'above' | 'below'>; readonly isOpen: boolean; readonly query: string; readonly choices: readonly Choice[]; readonly picked: number; readonly onPick: (choice: Choice) => void; readonly onHover: (index: number) => void }) {
  const shell = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const element = shell.current
    if (element === null) return
    if (!isOpen) {
      wasOpen.current = false
      return
    }
    const place = (keepsSide = false) => {
      const caret = editor.view.coordsAtPos(editor.state.selection.head)
      const view = window.visualViewport
      const [top, width, tall] = [view?.offsetTop ?? 0, view?.width ?? innerWidth, view?.height ?? innerHeight]
      const frame = element.offsetHeight - (list.current?.parentElement?.offsetHeight ?? 0)
      const above = caret.top - top - parseFloat(getComputedStyle(element).scrollMarginTop) - gap - edge - frame
      const below = top + tall - caret.bottom - gap - edge - frame
      const wanted = list.current?.scrollHeight ?? 0
      const isAbove = (keepsSide && side.current === 'above') || (below < Math.min(wanted, 320) && above > below)
      const left = Math.max(edge, Math.min(caret.left - 12, width - element.offsetWidth - edge))
      side.current = isAbove ? 'above' : 'below'
      element.dataset['side'] = side.current
      element.style.setProperty('--from', `${Math.max(12, caret.left - left)}px`)
      element.style.setProperty('--most', `${Math.min(384, Math.max(96, isAbove ? above : below))}px`)
      element.style.translate = isAbove ? `${left}px calc(${caret.top - gap}px - 100%)` : `${left}px ${caret.bottom + gap}px`
      setHeight(wanted)
    }
    if (!wasOpen.current) {
      element.style.transition = 'none'
      place()
      void element.offsetWidth
      element.style.transition = ''
    } else place(true)
    wasOpen.current = true
    const move = () => place()
    const follow = () => place(true)
    window.visualViewport?.addEventListener('resize', move)
    window.visualViewport?.addEventListener('scroll', move)
    window.addEventListener('scroll', follow, true)
    return () => {
      window.visualViewport?.removeEventListener('resize', move)
      window.visualViewport?.removeEventListener('scroll', move)
      window.removeEventListener('scroll', follow, true)
    }
  }, [editor, isOpen, query, choices])
  useEffect(() => {
    if (isOpen) list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [isOpen, picked, choices])
  const groups = [...new Set(choices.map((choice) => choice.group))].map((group) => ({ group, rows: choices.flatMap((choice, index) => (choice.group === group ? [{ choice, index }] : [])) }))
  return createPortal(
    <div ref={shell} data-open={isOpen} className="caret-list" aria-hidden={!isOpen}>
      <div className="caret-list-card">
        <div className="caret-list-clip" style={{ height }}>
          <div ref={list} id={id} role="listbox" aria-label="Suggestions" className="caret-list-rows">
            {groups.map(({ group, rows }) => (
              <div key={group} role="group" aria-label={group} className="caret-list-group">
                <div aria-hidden className="caret-list-heading px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground/80">
                  {group}
                </div>
                {rows.map(({ choice, index }) => (
                  <div key={`${choice.kind}:${choice.id}`} role="presentation" className="caret-list-row" style={{ '--i': Math.min(index, 6) } as React.CSSProperties}>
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
                        {icons[choice.kind]}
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

export function MessageBox({ value, onChange, placeholder, audience, id, className, isFocusedFirst = false }: { readonly value: string; readonly onChange: (value: string) => void; readonly placeholder: string; readonly audience: Audience; readonly id?: string; readonly className?: string; readonly isFocusedFirst?: boolean }) {
  const known = useKnown()
  const listId = useId()
  const [menu, setMenu] = useState<Menu | null>(null)
  const [shown, setShown] = useState<Menu | null>(null)
  const [chosen, setChosen] = useState(0)
  const [isFocused, setFocused] = useState(false)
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
  const choices = useMemo(() => (shown === null ? [] : choicesOf(shown.trigger, shown.query)), [shown, known, names, readers, skills])
  const isOpen = menu !== null && isFocused && choices.length > 0
  const picked = Math.min(chosen, Math.max(choices.length - 1, 0))
  const written = useRef(value)
  const side = useRef<'above' | 'below'>('below')
  const labelOf = useLabels(value, known)

  const live = useRef<Live>(null as unknown as Live)
  const parse = (text: string, pasted?: { readonly around: string }): JSONContent => {
    const named = skillsIn(pasted?.around ?? text)
    const agents = pasted === undefined ? [] : known.sessions
    return {
      type: 'doc',
      content: text.split('\n').map((line) => ({
        type: 'paragraph',
        content: partsOf(line, agents, named, hashtags).map((part) => (part.tag === undefined ? { type: 'text', text: part.text } : { type: 'text', text: labelOf(part.tag, part.text), marks: [{ type: 'tag', attrs: { ...part.tag, written: part.text, label: labelOf(part.tag, part.text) } }] })),
      })),
    }
  }
  live.current = {
    parse,
    typedPartsOf: (text) => partsOf(text, known.sessions, names, hashtags),
    labelOf,
    choicesOf,
    onMenu: (next) => {
      setMenu(next)
      if (next === null) return
      setShown(next)
      setChosen(0)
    },
    onMenuKey: (key) => {
      if (!isOpen) return false
      const onward = side.current === 'above' ? 'ArrowUp' : 'ArrowDown'
      if (key === 'ArrowDown' || key === 'ArrowUp') setChosen((picked + (key === onward ? 1 : choices.length - 1)) % choices.length)
      else if (key === 'Enter' || key === 'Tab') menu.pick(choices[picked]!)
      else return false
      return true
    },
  }
  const isListOpen = useRef(false)
  isListOpen.current = isOpen
  const change = useRef(onChange)
  change.current = onChange

  const editor = useEditor({
    extensions: useMemo(() => [Document, Paragraph, WrittenText, UndoRedo, TagMark, typedNames(live), suggestions(live)], []),
    content: parse(value),
    autofocus: isFocusedFirst ? 'end' : false,
    enablePasteRules: false,
    coreExtensionOptions: { clipboardTextSerializer: { blockSeparator: '\n' } },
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
        if (event.key !== 'Enter' || event.isComposing) return false
        if (event.shiftKey) return splitBlock(view.state, view.dispatch)
        const isNext = event.metaKey || event.ctrlKey
        if (isListOpen.current || (!isNext && matchMedia('(pointer: coarse)').matches)) return false
        view.dom.closest('form')?.requestSubmit()
        return true
      },
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain') ?? ''
        if (text === '') return false
        const pasted = view.state.schema.nodeFromJSON(live.current.parse(text.replace(/\r\n?/g, '\n'), { around: `${written.current} ${text}` }))
        view.dispatch(view.state.tr.replaceSelection(new Slice(Fragment.from(pasted.content), 1, 1)).scrollIntoView())
        return true
      },
    },
    onUpdate: ({ editor: changed }) => {
      written.current = textOf(changed)
      change.current(written.current)
    },
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  })

  useEffect(() => {
    if (value === written.current) return
    written.current = value
    editor.commands.setContent(live.current.parse(value), { emitUpdate: false })
    if (editor.isFocused) editor.commands.focus('end')
  }, [editor, value])

  useEffect(() => {
    if (names.size > 0 && !editor.isFocused) editor.commands.setContent(live.current.parse(written.current), { emitUpdate: false })
  }, [editor, names])

  useEffect(() => editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false)), [editor, names, known.sessions])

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
      <CaretList id={listId} editor={editor} side={side} isOpen={isOpen} query={shown?.query ?? ''} choices={choices} picked={picked} onPick={(choice) => menu?.pick(choice)} onHover={setChosen} />
      <span className="sr-only" aria-live="polite">
        {isOpen ? `${choices.length} found. Up and down move, Enter picks.` : ''}
      </span>
    </div>
  )
}
