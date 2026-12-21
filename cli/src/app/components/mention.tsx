import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Bot, Clock, FolderGit2, Hash, MessageSquareText } from 'lucide-react'
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { chipTitle, fromNow, timeChip, choicesFor, composerParts, nameOf, plainReferences, withLabels, sessionOf, typingMention, withParents, type Choice, type Known, type Ref, type RefKind } from '../../shared/mentions.js'
import type { Session } from '../../shared/schemas.js'
import { queries, queryClient } from '../lib/query.js'
import { titleOf, withoutFrontMatter } from '../lib/text.js'
import { ago } from '../lib/time.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'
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
  time: <Clock className="size-3.5" />,
}

const groups: Readonly<Record<RefKind, string>> = { agent: 'Agents', project: 'Projects', channel: 'Channels', thread: 'Threads', time: 'Times' }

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

const flash = (element: Element) => element.animate([{ backgroundColor: 'color-mix(in oklab, var(--color-primary) 22%, transparent)' }, { backgroundColor: 'transparent' }], { duration: 1600, easing: 'ease-out' })

const message = (id: string, tries = 40): void => {
  const shown = document.querySelector(`[data-message-id="${CSS.escape(id)}"]`)
  if (shown === null) return void (tries > 0 && window.setTimeout(() => message(id, tries - 1), 75))
  shown.scrollIntoView({ block: 'center' })
  flash(shown)
}

export function useOpenReference() {
  const navigate = useNavigate()
  return (id: string) => {
    const here = document.querySelector(`[data-message-id="${CSS.escape(id)}"]`)
    if (here !== null) {
      here.scrollIntoView({ block: 'center', behavior: 'smooth' })
      flash(here)
      return
    }
    void queryClient
      .fetchQuery(queries.thread(id))
      .then(({ message }) => navigate({ to: '/board', search: (before) => ({ ...(location.pathname === '/board' ? before : {}), thread: message.id, ...(message.id === id ? {} : { at: id }) }) }))
      .then(() => message(id))
  }
}

function ThreadCard({ id }: { readonly id: string }) {
  const sessions = useMentionables()
  const thread = useQuery(queries.thread(id))
  if (thread.data === undefined) return <span className="text-muted-foreground">Reading…</span>
  const { message, replies } = thread.data
  const post = [message, ...replies].find((each) => each.id === id)
  const last = replies.at(-1) ?? message
  if (post !== undefined && post.id !== message.id)
    return (
      <span className="flex flex-col gap-1 py-0.5">
        <span className="text-muted-foreground">
          <span className="font-medium text-foreground">{post.author.name}</span> · {new Date(post.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · #{message.channel}
        </span>
        <span className="line-clamp-3">{plainReferences(withoutFrontMatter(withLabels(post.text, post.references)).replace(/\s+/g, ' ').trim(), sessions)}</span>
      </span>
    )
  return (
    <span className="flex flex-col gap-1 py-0.5">
      <span className="font-medium">{chipTitle(plainReferences(titleOf(withLabels(message.text, message.references)), sessions))}</span>
      <span className="text-muted-foreground">
        #{message.channel}
        {message.labels['stage'] === undefined ? '' : ` · ${message.labels['stage']}`} · {replies.length} {replies.length === 1 ? 'reply' : 'replies'} · last {ago(last.createdAt)} ago
      </span>
    </span>
  )
}

const isMessageId = (id: string) => !id.startsWith('th_') || id.includes('-')

function ThreadChip({ id, label }: { readonly id: string; readonly label?: string | undefined }) {
  const sessions = useMentionables()
  const isLabeled = label !== undefined && label !== id
  const thread = useQuery({ ...queries.thread(id), enabled: !isLabeled || isMessageId(id) })
  const open = useOpenReference()
  const post = thread.data === undefined || thread.data.message.id === id ? undefined : thread.data.replies.find((each) => each.id === id)
  const title =
    post !== undefined
      ? `${post.author.name}: ${chipTitle(plainReferences(titleOf(withLabels(post.text, post.references)), sessions))}`
      : isLabeled
        ? chipTitle(plainReferences(label, sessions))
        : thread.data === undefined
          ? undefined
          : chipTitle(plainReferences(titleOf(withLabels(thread.data.message.text, thread.data.message.references)), sessions))
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a
            href={`/board?thread=${encodeURIComponent(id)}`}
            onClick={(event) => {
              event.preventDefault()
              open(id)
            }}
            className={cn(chip, 'max-w-80')}
          />
        }
      >
        <span className="truncate">{post === undefined ? '#' : ''}{title ?? id}</span>
      </TooltipTrigger>
      <TooltipPopup side="top" align="start" className="max-w-96 text-[13px]">
        <ThreadCard id={id} />
      </TooltipPopup>
    </Tooltip>
  )
}

function TimeChip({ instant }: { readonly instant: string }) {
  const at = new Date(instant)
  if (Number.isNaN(at.getTime())) return <span className={chip}>{instant}</span>
  return (
    <Tooltip>
      <TooltipTrigger render={<time dateTime={at.toISOString()} className={cn(chip, 'cursor-default')} />}>
        <Clock className="size-3 self-center" />
        {timeChip(instant, new Date())}
      </TooltipTrigger>
      <TooltipPopup side="top" className="text-[13px]">
        <span className="flex flex-col gap-0.5 py-0.5">
          <span className="font-medium">{at.toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          <span className="text-muted-foreground">{at.toISOString().slice(0, 16).replace('T', ' ')} UTC</span>
          <span className="text-muted-foreground">{fromNow(instant, new Date())}</span>
        </span>
      </TooltipPopup>
    </Tooltip>
  )
}

export function Reference({ kind, id, label }: Ref) {
  const sessions = useMentionables()
  if (kind === 'time') return <TimeChip instant={id} />
  if (kind === 'thread') return <ThreadChip id={id} label={label} />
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
  if (session === undefined) return <span className={chip}>@{label ?? nameOf(id, sessions)}</span>
  return (
    <Link to="/sessions/$id" params={{ id: session.id }} className={chip}>
      @{session.title}
    </Link>
  )
}

const letters = 'px-1.5 text-[14px] leading-normal whitespace-pre-wrap [overflow-wrap:break-word] [scrollbar-gutter:stable] pointer-coarse:text-[16px]'

export function MessageBox({ value, onChange, placeholder }: { readonly value: string; readonly onChange: (value: string) => void; readonly placeholder: string }) {
  const known = useKnown()
  const listId = useId()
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
        <div id={listId} role="listbox" aria-label="Tag an agent, project, channel, or thread" className="absolute bottom-full left-0 z-30 mb-2 max-h-96 w-96 max-w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl">
          {choices.map((choice, index) => (
            <div key={`${choice.kind}:${choice.id}`}>
              {choices[index - 1]?.kind !== choice.kind && <div className="px-2.5 pt-1.5 pb-0.5 text-[11px] font-medium text-muted-foreground/70">{groups[choice.kind]}</div>}
              <button
                type="button"
                id={`${listId}-${index}`}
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
        <div ref={drawn} aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', letters)}>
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
          aria-label={placeholder}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={choices.length > 0}
          aria-controls={choices.length > 0 ? listId : undefined}
          aria-activedescendant={choices.length > 0 ? `${listId}-${picked}` : undefined}
          className={cn('relative block field-sizing-content max-h-72 min-h-12 w-full resize-none bg-transparent text-transparent caret-foreground outline-none placeholder:text-muted-foreground/70 selection:bg-primary/25 selection:text-transparent', letters)}
        />
      </div>
    </div>
  )
}
