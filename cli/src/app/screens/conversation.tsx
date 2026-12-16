import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowUp, ChevronRight, Square, Terminal } from 'lucide-react'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { isWorking } from '../../shared/rows.js'
import { promptOf } from '../../shared/prompts.js'
import type { Message, Session } from '../../shared/schemas.js'
import { Markdown } from '../components/markdown.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { queries, queryClient } from '../lib/query.js'
import { clock } from '../lib/time.js'

type Item =
  | { readonly kind: 'prompt'; readonly message: Message; readonly from?: string; readonly text: string }
  | { readonly kind: 'reply' | 'notice' | 'command'; readonly message: Message }
  | { readonly kind: 'calls'; readonly id: string; readonly calls: readonly { readonly call: Message; readonly result?: Message }[] }

const toolKinds: Readonly<Record<string, readonly [string, string]>> = {
  Bash: ['Ran', 'shell command'],
  Read: ['Read', 'file'],
  Grep: ['Searched for', 'pattern'],
  Glob: ['Searched for', 'pattern'],
  Edit: ['Edited', 'file'],
  Write: ['Wrote', 'file'],
}

function callsLabel(calls: readonly Message[]): string {
  const counts = new Map<string, { verb: string; noun: string; count: number }>()
  for (const call of calls) {
    const [verb, noun] = toolKinds[call.name ?? ''] ?? ['Called', 'tool']
    const key = `${verb} ${noun}`
    const counted = counts.get(key) ?? { verb, noun, count: 0 }
    counted.count += 1
    counts.set(key, counted)
  }
  const label = [...counts.values()].map(({ verb, noun, count }, index) => `${index === 0 ? verb : verb.toLowerCase()} ${count} ${noun}${count === 1 ? '' : 's'}`).join(', ')
  return label
}

function summaryOf(call: Message): string {
  const input = (call.input ?? {}) as Readonly<Record<string, unknown>>
  for (const key of ['description', 'command', 'file_path', 'pattern', 'path', 'skill', 'prompt', 'query', 'url']) {
    const value = input[key]
    if (typeof value === 'string' && value !== '') return value.split('\n')[0] ?? value
  }
  return ''
}

function outputOf(result: Message | undefined): string {
  const output = result?.output
  if (typeof output === 'string') return output
  if (Array.isArray(output)) return output.map((part: unknown) => (typeof part === 'object' && part !== null && typeof (part as { text?: unknown }).text === 'string' ? (part as { text: string }).text : '')).join('\n')
  return output === undefined ? '' : JSON.stringify(output, null, 2)
}

export function itemsOf(messages: readonly Message[]): Item[] {
  const items: Item[] = []
  const results = new Map(messages.filter((message) => message.type === 'toolResult').map((message) => [message.callId, message]))
  for (const message of messages) {
    if (message.type === 'prompt') items.push({ kind: 'prompt', message, ...promptOf(message) })
    else if (message.type === 'reply' || message.type === 'notice' || message.type === 'command') {
      if ((message.text ?? '').trim() !== '') items.push({ kind: message.type, message })
    } else if (message.type === 'toolCall') {
      const last = items.at(-1)
      const entry = { call: message, ...(results.get(message.callId) === undefined ? {} : { result: results.get(message.callId) as Message }) }
      if (last?.kind === 'calls') items[items.length - 1] = { ...last, calls: [...last.calls, entry] }
      else items.push({ kind: 'calls', id: message.id, calls: [entry] })
    }
  }
  return items
}

function Calls({ item }: { readonly item: Extract<Item, { kind: 'calls' }> }) {
  const [isOpen, setOpen] = useState(false)
  const hasError = item.calls.some(({ result }) => result?.isError === true)
  return (
    <div className="text-[13px]">
      <button type="button" onClick={() => setOpen(!isOpen)} className="flex items-center gap-1.5 rounded-md px-1 py-0.5 text-muted hover:bg-hover hover:text-fg">
        <ChevronRight className={cn('size-3.5 transition-transform', isOpen && 'rotate-90')} />
        <Terminal className="size-3.5" />
        <span>{callsLabel(item.calls.map(({ call }) => call))}</span>
        {hasError && <span className="text-danger">· failed</span>}
      </button>
      {isOpen && (
        <div className="mt-1 ml-2 flex flex-col gap-2 border-l border-line pl-4">
          {item.calls.map(({ call, result }) => (
            <div key={call.id} className="flex flex-col gap-1">
              <div className="flex gap-2 font-mono text-xs">
                <span className="shrink-0 text-accent">{call.name}</span>
                <span className="min-w-0 break-all text-muted">{summaryOf(call)}</span>
              </div>
              {result !== undefined && outputOf(result) !== '' && <pre className={cn('max-h-64 overflow-auto rounded-md border border-line bg-panel px-2.5 py-1.5 font-mono text-xs whitespace-pre-wrap', result.isError === true ? 'text-danger' : 'text-muted')}>{outputOf(result).slice(0, 6000)}</pre>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const ItemView = memo(function ItemView({ item, isMarked }: { readonly item: Item; readonly isMarked: boolean }) {
  switch (item.kind) {
    case 'prompt':
      return (
        <div id={`m-${item.message.id}`} className={cn('flex flex-col gap-1 rounded-xl border border-line bg-raised px-3.5 py-2.5', isMarked && 'ring-2 ring-accent')}>
          <div className="flex items-center gap-2 text-xs text-faint">
            <span className="font-medium text-muted">{item.from ?? 'You'}</span>
            <span>{clock(item.message.at)}</span>
          </div>
          <div className="max-h-80 overflow-y-auto">
            <Markdown text={item.text} />
          </div>
        </div>
      )
    case 'reply':
      return (
        <div id={`m-${item.message.id}`} className={cn('px-1', isMarked && 'rounded-lg ring-2 ring-accent')}>
          <Markdown text={item.message.text ?? ''} />
        </div>
      )
    case 'notice':
      return <div className="px-1 text-[13px] text-faint">✻ {item.message.text}</div>
    case 'command':
      return <div className="px-1 font-mono text-xs text-muted">› {item.message.text}</div>
    case 'calls':
      return <Calls item={item} />
  }
})

export function Conversation({ session, markedAt }: { readonly session: Session; readonly markedAt?: string | undefined }) {
  const messages = useQuery(queries.messages(session.id))
  const isMarkedLoaded = markedAt === undefined || messages.data === undefined || messages.data.some((message) => message.id === markedAt)
  const earlier = useQuery({ ...queries.turnMessages(session.id, markedAt ?? ''), enabled: !isMarkedLoaded })
  const earlierItems = useMemo(() => (isMarkedLoaded ? [] : itemsOf(earlier.data ?? [])), [isMarkedLoaded, earlier.data])
  const items = useMemo(() => itemsOf(messages.data ?? []), [messages.data])
  const scroller = useRef<HTMLDivElement>(null)
  const isPinned = useRef(true)

  useLayoutEffect(() => {
    const element = scroller.current
    if (element === null) return
    if (markedAt !== undefined) {
      document.getElementById(`m-${markedAt}`)?.scrollIntoView({ block: 'center' })
      return
    }
    if (isPinned.current) element.scrollTop = element.scrollHeight
  }, [items, earlierItems, markedAt])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto"
        onScroll={(event) => {
          const element = event.currentTarget
          isPinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
        }}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
          {messages.isPending && <p className="text-muted">Reading the conversation…</p>}
          {messages.isError && <p className="text-danger">{messages.error.message}</p>}
          {earlierItems.map((item) => (
            <ItemView key={item.kind === 'calls' ? item.id : item.message.id} item={item} isMarked={item.kind !== 'calls' && item.message.id === markedAt} />
          ))}
          {earlierItems.length > 0 && <div className="flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-line" />Latest messages<span className="h-px flex-1 bg-line" /></div>}
          {items.map((item) => (
            <ItemView key={item.kind === 'calls' ? item.id : item.message.id} item={item} isMarked={item.kind !== 'calls' && item.message.id === markedAt} />
          ))}
          {isWorking(session) && (
            <div className="flex min-w-0 items-center gap-2 px-1 text-[13px] text-working">
              <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-working" />
              <span className="truncate">{session.openCall === undefined ? 'Thinking' : `${session.openCall.tool}: ${session.openCall.summary.split('\n')[0]}`}</span>
            </div>
          )}
        </div>
      </div>
      <Composer session={session} />
    </div>
  )
}

function Composer({ session }: { readonly session: Session }) {
  const [text, setText] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const send = useMutation({
    mutationFn: (prompt: string) => read(api.sessions[':id'].prompt.$post({ param: { id: session.id }, json: { text: prompt } })),
    onSuccess: () => {
      setText('')
      void queryClient.invalidateQueries({ queryKey: ['messages', session.id] })
    },
  })
  const stop = useMutation({ mutationFn: () => read(api.sessions[':id'].stop.$post({ param: { id: session.id } })) })
  useEffect(() => {
    const element = field.current
    if (element === null) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 240)}px`
  }, [text])
  const submit = () => {
    if (text.trim() !== '' && !send.isPending) send.mutate(text)
  }
  return (
    <div className="shrink-0 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-3xl flex-col gap-1.5">
        {(send.isError || stop.isError) && <p className="text-xs text-danger">{(send.error ?? stop.error)?.message}</p>}
        {send.isSuccess && send.data.state === 'queued' && isWorking(session) && <p className="text-xs text-muted">Sent. It reaches {session.title} when its turn ends.</p>}
        {session.waitingFor !== undefined && session.process?.status === 'waiting' && <p className="text-xs text-needs">This session waits on a dialog in its terminal. Answer it there.</p>}
        <div className="flex items-end gap-2 rounded-xl border border-line bg-raised px-3 py-2 focus-within:border-accent">
          <textarea
            id="prompt"
            ref={field}
            rows={1}
            value={text}
            placeholder={`Message ${session.title}`}
            className="max-h-60 min-h-6 flex-1 resize-none bg-transparent text-[14px] text-fg placeholder:text-faint focus:outline-none"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
              if (event.key === 'Escape') event.currentTarget.blur()
            }}
          />
          {isWorking(session) && (
            <button type="button" onClick={() => stop.mutate()} title="Stop" className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-line text-muted hover:text-fg">
              <Square className="size-3 fill-current" />
            </button>
          )}
          <button type="button" onClick={submit} disabled={text.trim() === '' || send.isPending} title="Send" className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-fg disabled:opacity-40">
            <ArrowUp className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
