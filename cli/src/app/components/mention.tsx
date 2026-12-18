import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type KeyboardEvent } from 'react'
import { insertedMention, mentionable, nameOf, typingMention } from '../../shared/mentions.js'
import type { Session } from '../../shared/schemas.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'

const noSessions: readonly Session[] = []

export const useMentionables = () => useQuery(queries.sessions()).data ?? noSessions

export function Mention({ id }: { readonly id: string }) {
  const sessions = useMentionables()
  return <span className="whitespace-nowrap rounded bg-primary/12 px-0.5 font-medium text-primary">@{nameOf(id, sessions)}</span>
}

export function MessageBox({ value, onChange, placeholder }: { readonly value: string; readonly onChange: (value: string) => void; readonly placeholder: string }) {
  const sessions = useMentionables()
  const box = useRef<HTMLTextAreaElement>(null)
  const [caret, setCaret] = useState(0)
  const [chosen, setChosen] = useState(0)
  const [isDismissed, setDismissed] = useState(false)
  const query = typingMention(value.slice(0, caret))
  const choices = query === undefined || isDismissed ? [] : mentionable(query, sessions)
  const picked = Math.min(chosen, Math.max(choices.length - 1, 0))
  const pick = (session: Session) => {
    const start = caret - (query?.length ?? 0) - 1
    const inserted = insertedMention(session)
    onChange(value.slice(0, start) + inserted + value.slice(caret))
    const after = start + inserted.length
    setCaret(after)
    requestAnimationFrame(() => box.current?.setSelectionRange(after, after))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const choice = choices[picked]
    if (choice !== undefined) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        setChosen((picked + (event.key === 'ArrowDown' ? 1 : choices.length - 1)) % choices.length)
        return
      }
      if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault()
        pick(choice)
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        setDismissed(true)
        return
      }
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }
  return (
    <div className="relative flex flex-col">
      {choices.length > 0 && (
        <div role="listbox" aria-label="Mention an agent" className="absolute bottom-full left-0 z-30 mb-2 w-80 max-w-full rounded-xl border border-border bg-popover p-1 shadow-xl">
          {choices.map((session, index) => (
            <button
              key={session.id}
              type="button"
              role="option"
              aria-selected={index === picked}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setChosen(index)}
              onClick={() => pick(session)}
              className={cn('flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-[13px]', index === picked && 'bg-accent')}
            >
              <span className="shrink-0 font-medium">{session.title}</span>
              <span className="ml-auto min-w-0 truncate text-xs text-muted-foreground/70">{[session.project.split('/').at(-1), session.device?.name].filter(Boolean).join(' · ')}</span>
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={box}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setCaret(event.target.selectionStart)
          setChosen(0)
          setDismissed(false)
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        onKeyDown={onKeyDown}
        onBlur={() => setDismissed(true)}
        onFocus={() => setDismissed(false)}
        rows={2}
        placeholder={placeholder}
        className="field-sizing-content max-h-72 min-h-12 resize-none bg-transparent px-1.5 text-[14px] outline-none placeholder:text-muted-foreground/70"
      />
    </div>
  )
}
