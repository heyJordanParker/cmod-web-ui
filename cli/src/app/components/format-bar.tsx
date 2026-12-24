import type { Editor, JSONContent } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { useEditorState } from '@tiptap/react'
import { Bold, Code, Italic, List, ListOrdered, SquareCode, Strikethrough, TextQuote, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { written } from '../lib/draft.js'
import { SelectionBar } from './selection-bar.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

type Format = { readonly name: string; readonly type: string; readonly key: string; readonly Icon: LucideIcon; readonly toggle: (editor: Editor) => void }

/** The selected blocks as one block of code, each written as the message says it, or a block's lines as text again. */
export const toggleCodeBlock = (editor: Editor): boolean =>
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const { $from, $to } = tr.selection
      const { nodes } = tr.doc.type.schema
      const isCode = $from.parent.type.spec.code === true
      const [start, end] = isCode ? [$from.before(), $from.after()] : [$from.before(1), $to.after(1)]
      const line = (type: string, said: string) => nodes[type]!.create(null, said === '' ? undefined : tr.doc.type.schema.text(said))
      const blocks = isCode ? $from.parent.textContent.split('\n').map((said) => line('paragraph', said)) : [line('codeBlock', written(tr.doc.slice(start, end).content.toJSON() as JSONContent[]))]
      tr.replaceWith(start, end, blocks)
      tr.setSelection(TextSelection.between(tr.doc.resolve(start + 1), tr.doc.resolve(start + blocks.reduce((size, block) => size + block.nodeSize, 0) - 1)))
      return true
    })
    .run()

const formats: readonly Format[] = [
  { name: 'Bold', type: 'bold', key: '⌘B', Icon: Bold, toggle: (editor) => editor.chain().focus().toggleBold().run() },
  { name: 'Italic', type: 'italic', key: '⌘I', Icon: Italic, toggle: (editor) => editor.chain().focus().toggleItalic().run() },
  { name: 'Strikethrough', type: 'strike', key: '⇧⌘S', Icon: Strikethrough, toggle: (editor) => editor.chain().focus().toggleStrike().run() },
  { name: 'Code', type: 'code', key: '⌘E', Icon: Code, toggle: (editor) => editor.chain().focus().toggleCode().run() },
  { name: 'Quote', type: 'blockquote', key: '⇧⌘B', Icon: TextQuote, toggle: (editor) => editor.chain().focus().toggleBlockquote().run() },
  { name: 'Code block', type: 'codeBlock', key: '⌥⌘C', Icon: SquareCode, toggle: toggleCodeBlock },
  { name: 'Numbered list', type: 'orderedList', key: '⇧⌘7', Icon: ListOrdered, toggle: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { name: 'Bulleted list', type: 'bulletList', key: '⇧⌘8', Icon: List, toggle: (editor) => editor.chain().focus().toggleBulletList().run() },
]

/** Styles the text a person selected in a message box. */
export function FormatBar({ editor }: { readonly editor: Editor }) {
  const { from, to, isText, active } = useEditorState({
    editor,
    selector: ({ editor: { state, isActive } }) => ({ from: state.selection.from, to: state.selection.to, isText: state.doc.textBetween(state.selection.from, state.selection.to).trim() !== '', active: formats.filter(({ type }) => editor.isActive(type)).map(({ type }) => type).join(' ') }),
  })
  const [isPressed, setPressed] = useState(false)
  const [moved, setMoved] = useState(0)
  useEffect(() => {
    const down = (event: PointerEvent) => event.target instanceof Element && event.target.closest('[data-quote-bar]') === null && setPressed(true)
    const up = () => setPressed(false)
    const move = () => setMoved((count) => count + 1)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    window.addEventListener('scroll', move, true)
    window.visualViewport?.addEventListener('resize', move)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
      window.removeEventListener('scroll', move, true)
      window.visualViewport?.removeEventListener('resize', move)
    }
  }, [])
  const at = useMemo(() => {
    if (!isText || isPressed) return null
    const box = editor.view.dom.getBoundingClientRect()
    const [start, end] = [editor.view.coordsAtPos(from), editor.view.coordsAtPos(to, -1)]
    if (end.bottom < box.top || start.top > box.bottom) return null
    const left = start.top === end.top ? (start.left + end.left) / 2 : (box.left + box.right) / 2
    return { isTouch: matchMedia('(pointer: coarse)').matches, left, top: Math.max(start.top, box.top), bottom: Math.min(end.bottom, box.bottom) }
  }, [editor, from, to, isText, isPressed, moved, active])
  if (at === null) return null
  const isOn = active.split(' ')
  const shown = isOn.includes('codeBlock') ? formats.filter(({ type }) => type === 'codeBlock') : formats
  return (
    <SelectionBar at={at} label="Format">
      {shown.map(({ name, type, key, Icon, toggle }) => (
        <Tooltip key={type}>
          <TooltipTrigger
            render={
              <button type="button" tabIndex={-1} aria-label={name} aria-pressed={isOn.includes(type)} className="quote-bar__button format-bar__button" onClick={() => toggle(editor)}>
                <Icon />
              </button>
            }
          />
          <TooltipPopup side="top">
            {name} <span className="ml-1.5 text-muted-foreground">{key}</span>
          </TooltipPopup>
        </Tooltip>
      ))}
    </SelectionBar>
  )
}
