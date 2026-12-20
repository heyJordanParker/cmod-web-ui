import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Bot, FolderGit2, Hash, MessageSquareText } from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { choicesFor, composerParts, nameOf, plainReferences, sessionOf, typingMention, withParents, type Choice, type Known, type Ref, type RefKind } from '../../shared/mentions.js'
import type { Session } from '../../shared/schemas.js'
import { queries } from '../lib/query.js'
import { titleOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'

const noSessions: readonly Session[] = []

export const useMentionables = () => {
  const sessions = useQuery(queries.sessions()).data ?? noSessions
  const agents = useQuery(queries.agents()).data?.agents
  return useMemo(() => (agents === undefined ? sessions : withParents(sessions, agents)), [sessions, agents])
}

const icons: Readonly<Record<RefKind, ReactNode>> = {
  agent: <Bot className="size-3.5" />,
  project: <FolderGit2 className="size-3.5" />,
  channel: <Hash className="size-3.5" />,
  thread: <MessageSquareText className="size-3.5" />,
}

const groups: Readonly<Record<RefKind, string>> = { agent: 'Agents', project: 'Projects', channel: 'Channels', thread: 'Threads' }

const chip = 'inline-flex max-w-full items-baseline gap-0.5 whitespace-nowrap rounded bg-primary/12 px-0.5 font-medium text-primary no-underline hover:bg-primary/20'

function useKnown(): Known {
  const sessions = useMentionables()
  const channels = useQuery(queries.channels()).data
  const threads = useQuery(queries.threads([], [])).data
  return useMemo(
    () => ({
      sessions,
      channels: (channels ?? []).map((each) => each.channel),
      threads: (threads?.threads ?? []).map((each) => ({ id: each.message.id, channel: each.message.channel, title: plainReferences(titleOf(each.message.text), sessions), at: (each.last ?? each.message).createdAt })),
    }),
    [sessions, channels, threads],
  )
}

function ThreadChip({ id }: { readonly id: string }) {
  const thread = useQuery(queries.thread(id))
  const sessions = useMentionables()
  const message = thread.data?.message
  if (message === undefined) return <span className={chip}>#{id}</span>
  return (
    <Link to="/board" search={{ channel: message.channel, thread: id }} className={cn(chip, "max-w-80")} title={`#${message.channel}`}>
      <span className="truncate">#{plainReferences(titleOf(message.text), sessions)}</span>
    </Link>
  )
}

export function Reference({ kind, id }: Ref) {
  const sessions = useMentionables()
  if (kind === 'thread') return <ThreadChip id={id} />
  if (kind === 'channel')
    return (
      <Link to="/board" search={{ channel: id }} className={chip}>
        #{id}
      </Link>
    )
  if (kind === 'project') {
    const [owner, name] = id.split('/')
    if (owner === undefined || name === undefined) return <span className={chip}>{id}</span>
    return (
      <Link to="/projects/$owner/$name" params={{ owner, name }} className={chip} title={id}>
        {name}
      </Link>
    )
  }
  const session = sessionOf(id, sessions)
  if (session === undefined) return <span className={chip}>@{nameOf(id, sessions)}</span>
  return (
    <Link to="/sessions/$id" params={{ id: session.id }} className={chip}>
      @{session.title}
    </Link>
  )
}

export function MessageBox({ value, onChange, placeholder }: { readonly value: string; readonly onChange: (value: string) => void; readonly placeholder: string }) {
  const known = useKnown()
  const box = useRef<HTMLTextAreaElement>(null)
  const drawn = useRef<HTMLDivElement>(null)
  const parts = useMemo(() => composerParts(value, known.sessions), [value, known.sessions])
  const [caret, setCaret] = useState(0)
  const [chosen, setChosen] = useState(0)
  const [isDismissed, setDismissed] = useState(false)
  const query = typingMention(value.slice(0, caret))
  const choices = useMemo(() => (query === undefined || isDismissed ? [] : choicesFor(query, known)), [query, isDismissed, known])
  const picked = Math.min(chosen, Math.max(choices.length - 1, 0))
  const pick = (choice: Choice) => {
    const start = caret - (query?.length ?? 0) - 1
    onChange(value.slice(0, start) + choice.insert + value.slice(caret))
    const after = start + choice.insert.length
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
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !matchMedia('(pointer: coarse)').matches) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }
  return (
    <div className="relative flex flex-col">
      {choices.length > 0 && (
        <div role="listbox" aria-label="Tag an agent, project, channel, or thread" className="absolute bottom-full left-0 z-30 mb-2 max-h-96 w-96 max-w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl">
          {choices.map((choice, index) => (
            <div key={`${choice.kind}:${choice.id}`}>
              {choices[index - 1]?.kind !== choice.kind && <div className="px-2.5 pt-1.5 pb-0.5 text-[11px] font-medium text-muted-foreground/70">{groups[choice.kind]}</div>}
              <button
                type="button"
                role="option"
                data-kind={choice.kind}
                aria-selected={index === picked}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setChosen(index)}
                onClick={() => pick(choice)}
                className={cn('flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-[13px]', index === picked && 'bg-accent')}
              >
                <span className="shrink-0 text-muted-foreground">{icons[choice.kind]}</span>
                <span className={cn('font-medium', choice.kind === 'thread' ? 'min-w-0 truncate' : 'shrink-0')}>{choice.label}</span>
                <span className="ml-auto min-w-0 shrink truncate text-xs text-muted-foreground/70">{choice.detail}</span>
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="relative">
        <div ref={drawn} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap px-1.5 text-[14px] [overflow-wrap:break-word]">
          {parts.map((part, index) =>
            part.isTag ? (
              <span key={index} data-tag className="rounded-[3px] bg-primary/12 text-primary ring-2 ring-primary/12">
                {part.text}
              </span>
            ) : (
              part.text
            ),
          )}
          {value.endsWith('\n') && '\u200b'}
        </div>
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
          onScroll={(event) => {
            if (drawn.current !== null) drawn.current.scrollTop = event.currentTarget.scrollTop
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDismissed(true)}
          onFocus={() => setDismissed(false)}
          rows={2}
          placeholder={placeholder}
          className="relative field-sizing-content max-h-72 min-h-12 w-full resize-none bg-transparent px-1.5 text-[14px] text-transparent caret-foreground outline-none [overflow-wrap:break-word] placeholder:text-muted-foreground/70 selection:bg-primary/25 selection:text-transparent"
        />
      </div>
    </div>
  )
}
