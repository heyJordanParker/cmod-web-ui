import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { Bold, Code, Italic, List, ListOrdered, Strikethrough, TextQuote, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { SelectionBar } from './selection-bar.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

type Format = { readonly name: string; readonly type: string; readonly key: string; readonly Icon: LucideIcon; readonly toggle: (editor: Editor) => void }

const formats: readonly Format[] = [
  { name: 'Bold', type: 'bold', key: '⌘B', Icon: Bold, toggle: (editor) => editor.chain().focus().toggleBold().run() },
  { name: 'Italic', type: 'italic', key: '⌘I', Icon: Italic, toggle: (editor) => editor.chain().focus().toggleItalic().run() },
  { name: 'Strikethrough', type: 'strike', key: '⇧⌘S', Icon: Strikethrough, toggle: (editor) => editor.chain().focus().toggleStrike().run() },
  { name: 'Code', type: 'code', key: '⌘E', Icon: Code, toggle: (editor) => editor.chain().focus().toggleCode().run() },
  { name: 'Numbered list', type: 'orderedList', key: '⇧⌘7', Icon: ListOrdered, toggle: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { name: 'Bulleted list', type: 'bulletList', key: '⇧⌘8', Icon: List, toggle: (editor) => editor.chain().focus().toggleBulletList().run() },
  { name: 'Quote', type: 'blockquote', key: '⇧⌘B', Icon: TextQuote, toggle: (editor) => editor.chain().focus().toggleBlockquote().run() },
]

/** Styles the text a person selected in a message box. */
export function FormatBar({ editor }: { readonly editor: Editor }) {
  const { from, to, isText, active } = useEditorState({
    editor,
    selector: ({ editor: { state, isActive } }) => ({ from: state.selection.from, to: state.selection.to, isText: state.doc.textBetween(state.selection.from, state.selection.to).trim() !== '' && !editor.isActive('codeBlock'), active: formats.filter(({ type }) => editor.isActive(type)).map(({ type }) => type).join(' ') }),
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
  return (
    <SelectionBar at={at} label="Format">
      {formats.map(({ name, type, key, Icon, toggle }) => (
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
