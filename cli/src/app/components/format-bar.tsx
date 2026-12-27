import type { ChainedCommands, Editor, JSONContent } from '@tiptap/core'
import { Extension, getMarkAttributes } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { useEditorState } from '@tiptap/react'
import { Bold, Check, Code, Heading1, Heading2, Heading3, Italic, Link, List, ListOrdered, SquareCode, Strikethrough, TextQuote, Type, Underline, Unlink, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { linkableOf, written } from '../lib/draft.js'
import { cn } from '../lib/utils.js'
import { SelectionBar, type SelectedAt } from './selection-bar.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

type Format = { readonly name: string; readonly type: string; readonly key: string; readonly Icon: LucideIcon; readonly toggle: (chain: ChainedCommands) => ChainedCommands }
type Block = { readonly name: string; readonly type: string; readonly level?: 1 | 2 | 3; readonly key: string; readonly keys: string; readonly Icon: LucideIcon; readonly set: (chain: ChainedCommands) => ChainedCommands }

const isTag = (mark: { readonly type: string }) => mark.type === 'tag'
/** Code holds words and no formats. A tag and a file stay as they are written. */
const unformatted = ({ marks, content, ...node }: JSONContent): JSONContent => ({ ...node, ...(marks === undefined ? {} : { marks: marks.filter(isTag) }), ...(content === undefined ? {} : { content: content.map(unformatted) }) })

/** The selected blocks as one block of code, or a block's lines as text again. */
const toggleCodeBlock = (editor: Editor): boolean =>
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const { $from, $to } = tr.selection
      const { nodes } = tr.doc.type.schema
      const isCode = $from.parent.type.spec.code === true
      const [start, end] = isCode ? [$from.before(), $from.after()] : [$from.before(1), $to.after(1)]
      const line = (type: string, said: string) => nodes[type]!.create(null, said === '' ? undefined : tr.doc.type.schema.text(said))
      const blocks = isCode ? $from.parent.textContent.split('\n').map((said) => line('paragraph', said)) : [line('codeBlock', written((tr.doc.slice(start, end).content.toJSON() as JSONContent[]).map(unformatted)))]
      tr.replaceWith(start, end, blocks)
      tr.setSelection(TextSelection.between(tr.doc.resolve(start + 1), tr.doc.resolve(start + blocks.reduce((size, block) => size + block.nodeSize, 0) - 1)))
      return true
    })
    .run()

const heading = (level: 1 | 2 | 3) => (chain: ChainedCommands) => chain.setNode('heading', { level })

/** What Notion's "Turn into" offers and a message can say, with Notion's keys. */
const blocks: readonly Block[] = [
  { name: 'Text', type: 'paragraph', key: '⌥⌘0', keys: 'Mod-Alt-0', Icon: Type, set: (chain) => chain },
  { name: 'Heading 1', type: 'heading', level: 1, key: '⌥⌘1', keys: 'Mod-Alt-1', Icon: Heading1, set: heading(1) },
  { name: 'Heading 2', type: 'heading', level: 2, key: '⌥⌘2', keys: 'Mod-Alt-2', Icon: Heading2, set: heading(2) },
  { name: 'Heading 3', type: 'heading', level: 3, key: '⌥⌘3', keys: 'Mod-Alt-3', Icon: Heading3, set: heading(3) },
  { name: 'Bulleted list', type: 'bulletList', key: '⌥⌘5', keys: 'Mod-Alt-5', Icon: List, set: (chain) => chain.toggleBulletList() },
  { name: 'Numbered list', type: 'orderedList', key: '⌥⌘6', keys: 'Mod-Alt-6', Icon: ListOrdered, set: (chain) => chain.toggleOrderedList() },
  { name: 'Quote', type: 'blockquote', key: '⇧⌘B', keys: 'Mod-Shift-b', Icon: TextQuote, set: (chain) => chain.setBlockquote() },
  { name: 'Code', type: 'codeBlock', key: '⌥⌘8', keys: 'Mod-Alt-8', Icon: SquareCode, set: (chain) => chain },
]

/** The block the cursor is in, the innermost one the menu names. */
const blockAt = (editor: Editor): Block => {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth > 0; depth--) {
    const { type, attrs } = $from.node(depth)
    const found = blocks.find((block) => block.type !== 'paragraph' && block.type === type.name && (block.level === undefined || block.level === Math.min(attrs['level'], 3)))
    if (found !== undefined) return found
  }
  return blocks[0]!
}

const turnInto = (editor: Editor, block: Block): boolean => {
  const now = blockAt(editor)
  if (now === block) return editor.commands.focus()
  if (now.type === 'codeBlock') toggleCodeBlock(editor)
  if (block.type === 'codeBlock') return editor.chain().clearNodes().run() && toggleCodeBlock(editor)
  return block.set(editor.chain().focus().clearNodes()).run()
}

export const BlockKeys = Extension.create({ name: 'blockKeys', priority: 200, addKeyboardShortcuts: () => Object.fromEntries(blocks.map((block) => [block.keys, ({ editor }: { editor: Editor }) => turnInto(editor, block)])) })

/** Notion's order. */
const formats: readonly Format[] = [
  { name: 'Bold', type: 'bold', key: '⌘B', Icon: Bold, toggle: (chain) => chain.toggleBold() },
  { name: 'Italic', type: 'italic', key: '⌘I', Icon: Italic, toggle: (chain) => chain.toggleItalic() },
  { name: 'Underline', type: 'underline', key: '⌘U', Icon: Underline, toggle: (chain) => chain.toggleUnderline() },
  { name: 'Link', type: 'link', key: '⌘K', Icon: Link, toggle: (chain) => chain },
  { name: 'Strikethrough', type: 'strike', key: '⇧⌘S', Icon: Strikethrough, toggle: (chain) => chain.toggleStrike() },
  { name: 'Code', type: 'code', key: '⌘E', Icon: Code, toggle: (chain) => chain.toggleCode() },
]

/** Whether there are words to link, or a link to change. */
export const canLink = (editor: Editor): boolean => {
  const { from, to, $from } = editor.state.selection
  return $from.parent.type.spec.code !== true && (editor.isActive('link') || editor.state.doc.textBetween(from, to).trim() !== '')
}

/** Where the address of the selected words is typed. The words stay marked while the cursor is in it. */
function LinkField({ editor, onDone }: { readonly editor: Editor; readonly onDone: () => void }) {
  const [address, setAddress] = useState(() => String(getMarkAttributes(editor.state, 'link')['href'] ?? ''))
  const [isRefused, setRefused] = useState(false)
  const had = useRef(address !== '').current
  const { from, to } = editor.state.selection
  useEffect(() => {
    const key = new PluginKey('linking')
    editor.registerPlugin(new Plugin({ key, props: { decorations: ({ doc, selection }) => DecorationSet.create(doc, [Decoration.inline(selection.from, selection.to, { class: 'message-linking' })]) } }))
    return () => void (editor.isDestroyed || editor.unregisterPlugin(key))
  }, [editor])
  const leave = (change: (chain: ChainedCommands) => ChainedCommands) => {
    onDone()
    change(editor.chain().focus()).run()
  }
  const whole = (chain: ChainedCommands) => (from === to ? chain.extendMarkRange('link') : chain)
  const save = () => {
    const href = linkableOf(address)
    if (address.trim() === '' && had) leave((chain) => whole(chain).unsetMark('link'))
    else if (href === undefined) setRefused(true)
    else leave((chain) => whole(chain).setMark('link', { href }))
  }
  return (
    <div data-link-field className="format-link" onKeyDown={(event) => event.stopPropagation()}>
      <input
        autoFocus
        type="text"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={address}
        placeholder="Paste a link"
        aria-label="Link address"
        aria-invalid={isRefused}
        onFocus={(event) => event.target.select()}
        onBlur={onDone}
        onChange={(event) => (setAddress(event.target.value), setRefused(false))}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return
          event.preventDefault()
          if (event.key === 'Enter') save()
          else leave((chain) => chain)
        }}
      />
      {had && (
        <button type="button" aria-label="Remove link" className="format-bar__button" onClick={() => leave((chain) => whole(chain).unsetMark('link'))}>
          <Unlink />
        </button>
      )}
      <button type="button" aria-label="Save link" disabled={address.trim() === ''} className="format-bar__button" onClick={save}>
        <Check />
      </button>
    </div>
  )
}

function Tools({ editor, active, block, onLink }: { readonly editor: Editor; readonly active: readonly string[]; readonly block: Block; readonly onLink: () => void }) {
  const [menu, setMenu] = useState<SelectedAt | null>(null)
  const shown = block.type === 'codeBlock' ? [] : formats
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Turn into, now ${block.name}`}
              aria-haspopup="menu"
              aria-expanded={menu !== null}
              className="format-bar__button"
              onClick={(event) => {
                const { left, top, bottom } = event.currentTarget.getBoundingClientRect()
                setMenu(menu === null ? { isTouch: false, left: left - 5, top, bottom } : null)
              }}
            >
              <block.Icon />
            </button>
          }
        />
        <TooltipPopup side="top">Turn into</TooltipPopup>
      </Tooltip>
      {shown.map(({ name, type, key, Icon, toggle }) => (
        <Tooltip key={type}>
          <TooltipTrigger
            render={
              <button type="button" tabIndex={-1} aria-label={name} aria-pressed={active.includes(type)} disabled={type === 'link' && !canLink(editor)} className="format-bar__button" onClick={() => (type === 'link' ? onLink() : toggle(editor.chain().focus()).run())}>
                <Icon />
              </button>
            }
          />
          <TooltipPopup side="top">
            {name} <span className="ml-1.5 text-muted-foreground">{key}</span>
          </TooltipPopup>
        </Tooltip>
      ))}
      {menu !== null && (
        <SelectionBar at={menu} label="Turn into" role="menu" align="start" className="format-menu" onAway={() => setMenu(null)}>
          <p className="format-menu__title">Turn into</p>
          {blocks.map((each) => (
            <button key={each.name} type="button" role="menuitemradio" aria-checked={each === block} tabIndex={-1} className="format-menu__item" onClick={() => (setMenu(null), turnInto(editor, each))}>
              <each.Icon />
              <span>{each.name}</span>
              {each === block ? <Check /> : <kbd>{each.key}</kbd>}
            </button>
          ))}
        </SelectionBar>
      )}
    </>
  )
}

/** Notion's tools for a message: over the selected words with a mouse, and on a phone in a row under the text, over the keyboard, where they cover nothing. */
export function FormatBar({ editor, isTouch, isLinking, setLinking }: { readonly editor: Editor; readonly isTouch: boolean; readonly isLinking: boolean; readonly setLinking: (isLinking: boolean) => void }) {
  const { from, to, isText, active, block } = useEditorState({
    editor,
    selector: ({ editor: { state, isActive } }) => ({
      from: state.selection.from,
      to: state.selection.to,
      isText: state.doc.textBetween(state.selection.from, state.selection.to).trim() !== '',
      active: formats.filter(({ type }) => editor.isActive(type)).map(({ type }) => type).join(' '),
      block: blocks.indexOf(blockAt(editor)),
    }),
  })
  const [isPressed, setPressed] = useState(false)
  const [moved, setMoved] = useState(0)
  useEffect(() => {
    if (isTouch) return
    const down = (event: PointerEvent) => event.target instanceof Element && event.target.closest('[data-quote-bar]') === null && setPressed(true)
    const up = () => setPressed(false)
    const move = () => setMoved((count) => count + 1)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    window.addEventListener('scroll', move, true)
    window.addEventListener('resize', move)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
      window.removeEventListener('scroll', move, true)
      window.removeEventListener('resize', move)
    }
  }, [isTouch])
  const at = useMemo(() => {
    if (isTouch || isPressed || (!isText && !isLinking)) return null
    const box = editor.view.dom.getBoundingClientRect()
    const [start, end] = [editor.view.coordsAtPos(from), editor.view.coordsAtPos(to, from === to ? 1 : -1)]
    if (end.bottom < box.top || start.top > box.bottom) return null
    return { isTouch: false, left: (start.top === end.top ? start.left : box.left) - 6, top: Math.max(start.top, box.top), bottom: Math.min(end.bottom, box.bottom) }
  }, [editor, from, to, isText, isTouch, isPressed, isLinking, moved, active, block])
  const tools = isLinking ? <LinkField editor={editor} onDone={() => setLinking(false)} /> : <Tools editor={editor} active={active.split(' ')} block={blocks[block]!} onLink={() => setLinking(true)} />
  if (isTouch)
    return (
      <div role="toolbar" aria-label="Format" className="format-row" onPointerDown={(event) => event.target instanceof HTMLInputElement || event.preventDefault()}>
        {tools}
      </div>
    )
  return at === null ? null : (
    <SelectionBar at={at} label="Format" align="start" className={cn('format-bar', isLinking && 'format-bar--link')}>
      {tools}
    </SelectionBar>
  )
}
