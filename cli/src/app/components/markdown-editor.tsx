import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { languages } from '@codemirror/language-data'
import { yamlFrontmatter } from '@codemirror/lang-yaml'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { basicSetup } from 'codemirror'
import { useEffect, useRef } from 'react'

const live = HighlightStyle.define([
  { tag: tags.heading1, fontSize: '1.5em', fontWeight: '700' },
  { tag: tags.heading2, fontSize: '1.3em', fontWeight: '700' },
  { tag: tags.heading3, fontSize: '1.12em', fontWeight: '650' },
  { tag: [tags.heading4, tags.heading5, tags.heading6], fontWeight: '650' },
  { tag: tags.strong, fontWeight: '700' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.link, color: 'var(--color-primary)' },
  { tag: tags.url, color: 'var(--color-muted-foreground)' },
  { tag: tags.monospace, fontFamily: 'var(--font-mono)', fontSize: '0.92em', color: 'var(--color-foreground)' },
  { tag: tags.quote, color: 'var(--color-muted-foreground)', fontStyle: 'italic' },
  { tag: [tags.processingInstruction, tags.meta, tags.contentSeparator], color: 'color-mix(in oklab, var(--color-muted-foreground) 55%, transparent)' },
  { tag: [tags.keyword, tags.atom, tags.propertyName], color: 'var(--color-primary)' },
  { tag: tags.string, color: 'var(--color-success, #4ade80)' },
  { tag: tags.comment, color: 'var(--color-muted-foreground)' },
])

const theme = EditorView.theme(
  {
    '&': { backgroundColor: 'transparent', color: 'var(--color-foreground)', fontSize: '14px', height: '100%' },
    '.cm-scroller': { fontFamily: 'inherit', lineHeight: '1.65' },
    '.cm-content': { padding: '16px 0', caretColor: 'var(--color-foreground)' },
    '.cm-line': { padding: '0 20px' },
    '.cm-gutters': { display: 'none' },
    '.cm-activeLine': { backgroundColor: 'color-mix(in oklab, var(--color-foreground) 4%, transparent)' },
    '&.cm-focused': { outline: 'none' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'color-mix(in oklab, var(--color-primary) 30%, transparent)' },
    '.cm-cursor': { borderLeftColor: 'var(--color-foreground)' },
  },
  { dark: true },
)

export function MarkdownEditor({ value, onChange, onSave }: { readonly value: string; readonly onChange: (value: string) => void; readonly onSave: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const latest = useRef({ onChange, onSave })
  latest.current = { onChange, onSave }
  useEffect(() => {
    if (host.current === null) return
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          yamlFrontmatter({ content: markdown({ base: markdownLanguage, codeLanguages: languages }) }),
          syntaxHighlighting(live),
          theme,
          EditorView.lineWrapping,
          keymap.of([{ key: 'Mod-s', preventDefault: true, run: () => (latest.current.onSave(), true) }]),
          EditorView.updateListener.of((update) => update.docChanged && latest.current.onChange(update.state.doc.toString())),
        ],
      }),
    })
    view.current = editor
    return () => editor.destroy()
  }, [])
  useEffect(() => {
    const editor = view.current
    if (editor !== null && editor.state.doc.toString() !== value) editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } })
  }, [value])
  return <div ref={host} className="min-h-0 flex-1 overflow-hidden" />
}
