import { Part, PlainComposer, PlainText, SendButton } from '../components/part.js'
import { plainOf } from '../lib/text.js'
import { readAgain } from '../lib/lists.js'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { ArrowUp, ChevronRight, Copy, Link2, Loader2, ShieldQuestion, Square, Wrench, X } from 'lucide-react'
import { draftText, pullDrafts, useDrafts } from '../lib/drafts.js'
import { sendPrompt } from '../lib/send.js'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { askedIn, isWorking } from '../../shared/rows.js'
import { promptOf } from '../../shared/prompts.js'
import { sessionPath } from '../../shared/links.js'
import { dismissed, reasonsOf, withRefused, type Reason, type RefusedPrompt } from '../../shared/refused.js'
import { mostMessages, type Message, type Session } from '../../shared/schemas.js'
import { Box, optionList } from '../components/options.js'
import { describedIn } from '../../shared/options.js'
import { PlaceProvider, PressProvider } from '../components/press.js'
import { LinkOrigin } from '../components/file-preview.js'
import { SkillNames, useSkillsOf } from '../components/skill.js'
import { Markdown } from '../components/markdown.js'
import { ContextMenu, type Action } from '../components/ui/context-menu.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/utils.js'
import { copyLinkTo } from '../lib/link.js'
import { encodeMentions } from '../../shared/mentions.js'
import { useDirectory } from '../components/mention.js'
import { AttachedFiles, useAttachments } from '../components/attach.js'
import { MessageBox } from '../components/message-box.js'
import { useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { keptScroll, useKeptNumber, useKeptScroll } from '../lib/useKeptScroll.js'
import { sessionRoute } from '../router.js'
import { TimeLabel } from '../components/time.js'
import { Loading } from '../components/loading.js'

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
      <button type="button" onClick={() => setOpen(!isOpen)} className="group flex items-center gap-1.5 rounded-control py-0.5 text-muted-foreground/70 hover:text-muted-foreground">
        <Wrench className="size-3.5" />
        <span>{callsLabel(item.calls.map(({ call }) => call))}</span>
        {hasError && <span className="text-destructive">· one failed</span>}
        <ChevronRight className={cn('size-3.5 opacity-0 transition group-hover:opacity-100', isOpen && 'rotate-90 opacity-100')} />
      </button>
      {isOpen && (
        <div className="mt-2 flex flex-col overflow-hidden rounded-xl border border-border bg-card">
          {item.calls.map(({ call, result }) => (
            <div key={call.id} className="flex flex-col gap-1.5 border-b border-border px-3 py-2 last:border-0">
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="shrink-0 font-medium text-foreground">{call.name}</span>
                <span className="min-w-0 truncate text-muted-foreground">{summaryOf(call)}</span>
              </div>
              {result !== undefined && outputOf(result) !== '' && <pre className={cn('max-h-56 overflow-auto rounded-lg bg-background px-2.5 py-2 font-mono text-xs whitespace-pre-wrap', result.isError === true ? 'text-destructive' : 'text-muted-foreground')}>{outputOf(result).slice(0, 6000)}</pre>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const copyItems = (session: string, message: Message, text: string): Action[] => [
  { label: 'Copy link', icon: <Link2 />, onSelect: () => copyLinkTo(sessionPath(session, message.id)) },
  { label: 'Copy text', icon: <Copy />, onSelect: () => void navigator.clipboard.writeText(text) },
]

const plainItem = (item: Item): string => (item.kind === 'calls' ? item.calls.map(({ call, result }) => `${call.name}\n${summaryOf(call)}\n${outputOf(result)}`).join('\n\n') : item.kind === 'prompt' ? item.text : (item.message.text ?? ''))

const ItemView = memo(function ItemView({ item, session }: { readonly item: Item; readonly session: string }) {
  switch (item.kind) {
    case 'prompt':
      return (
        <ContextMenu items={copyItems(session, item.message, item.text)}>
        <div data-message-id={item.message.id} className="flex flex-col items-end gap-1">
          {item.from !== undefined && <span className="px-1 text-xs text-muted-foreground/70">From {item.from}</span>}
          <div className="max-h-96 max-w-[85%] overflow-y-auto rounded-2xl bg-popover px-4 py-2.5">
            <Markdown text={item.text} />
          </div>
          <TimeLabel at={item.message.at} className="px-1 text-xs text-muted-foreground/70 opacity-0 transition-opacity group-hover/thread:opacity-100" />
        </div>
        </ContextMenu>
      )
    case 'reply':
      return (
        <ContextMenu items={copyItems(session, item.message, item.message.text ?? '')}>
          <div data-message-id={item.message.id}>
            <Markdown text={item.message.text ?? ''} />
          </div>
        </ContextMenu>
      )
    case 'notice':
      return <div className="text-[13px] text-muted-foreground/70">{item.message.text}</div>
    case 'command':
      return <div className="text-[13px] text-muted-foreground">Ran {item.message.text}</div>
    case 'calls':
      return <Calls item={item} />
  }
})

export const pageSize = 300

export function Conversation({ session }: { readonly session: Session }) {
  const { at } = sessionRoute.useSearch()
  const place = `session ${session.id} ${at ?? ''}`
  const [last, setLast] = useKeptNumber(place, pageSize)
  const messages = useShown({ ...queries.messages(session.id, last, at), placeholderData: keepPreviousData })
  const items = useMemo(() => itemsOf(messages.data ?? []), [messages.data])
  const { names: skillNames } = useSkillsOf('/', { session: session.id })
  const scroller = useRef<HTMLDivElement>(null)
  const isPinned = useRef(at === undefined ? [null, 'end'].includes(keptScroll(place)) : keptScroll(place) === 'end')
  const hasEarlier = (messages.data?.length ?? 0) >= last && last < mostMessages
  const send = useMutation({ mutationFn: (prompt: string) => sendPrompt(session.id, prompt, null) })
  const answeredOn = useMemo(() => ({ session: session.id }), [session.id])
  const press = useMemo(() => ({ answer: (label: string) => send.mutate(label), isPending: send.isPending }), [send])

  useKeptScroll(scroller, place, {
    isReady: messages.data !== undefined,
    start: (element) => {
      const marked = at === undefined ? null : element.querySelector(`[data-message-id="${CSS.escape(at)}"]`)
      isPinned.current = marked === null
      if (marked === null) element.scrollTop = element.scrollHeight
      else marked.scrollIntoView({ block: 'center' })
    },
  })

  useLayoutEffect(() => {
    const element = scroller.current
    if (element !== null && isPinned.current) element.scrollTop = element.scrollHeight
  }, [items])

  useEffect(() => {
    const element = scroller.current
    const content = element?.firstElementChild
    if (element == null || content == null) return
    const watcher = new ResizeObserver(() => isPinned.current && (element.scrollTop = element.scrollHeight))
    watcher.observe(content)
    return () => watcher.disconnect()
  }, [])

  return (
    <PressProvider value={press}>
    <PlaceProvider value={answeredOn}>
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="group/thread min-h-0 flex-1 overflow-y-auto"
        onScroll={(event) => {
          const element = event.currentTarget
          isPinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
        }}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 md:px-6">
          {messages.isPending && <Loading shape="posts" className="px-0" />}
          {messages.isError && <p className="text-destructive">{messages.error.message}</p>}
          {hasEarlier && (
            <button type="button" disabled={messages.isFetching} onClick={() => setLast(Math.min((messages.data?.length ?? last) + pageSize, mostMessages))} className="self-center rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50">
              Show earlier messages
            </button>
          )}
          <LinkOrigin value={{ session: session.id }}>
          <SkillNames value={skillNames}>
            {items.map((item) => (
              <Part key={item.kind === 'calls' ? item.id : item.message.id} name="a message of a session" of={item} plain={() => <PlainText text={plainItem(item)} />}><ItemView item={item} session={session.id} /></Part>
            ))}
          </SkillNames>
          </LinkOrigin>
          {isWorking(session) && (
            <div className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
              <Loader2 className="size-3.5 shrink-0 animate-spin" />
              <span className="truncate">{session.openCall === undefined ? 'Thinking' : `${session.openCall.tool}: ${session.openCall.summary.split('\n')[0]}`}</span>
            </div>
          )}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
          <WaitingCard session={session} />
          <Part name="the message box of a session" of={session.id} plain={() => <PlainComposer draft={`session:${session.id}`} label="Message this session" action="Send" onSend={(text) => void sendPrompt(session.id, text, text)} />}>
            <Composer session={session} />
          </Part>
        </div>
      </div>
    </div>
    </PlaceProvider>
    </PressProvider>
  )
}

function WaitingCard({ session }: { readonly session: Session }) {
  const answer = useMutation({
    mutationFn: (picked: { readonly question: string; readonly choice: number }) => read(api.sessions[':id'].answer.$post({ param: { id: session.id }, json: picked })),
    onSettled: () => readAgain(['sessions']),
  })
  if (session.process?.status !== 'waiting' || session.waitingFor === undefined) return null
  const { tool: wanted, input, question = '', choices = [] } = session.waitingFor
  const described = describedIn(input)
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-needs/30 bg-needs/5 p-4">
      <div className="flex items-start gap-2.5">
        <ShieldQuestion className="mt-0.5 size-4 shrink-0 text-needs" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-medium">{askedIn(question) || (wanted === undefined ? `${plainOf(session.title, [])} asks you` : `${plainOf(session.title, [])} wants to run ${wanted}`)}</span>
          {wanted !== undefined && summaryOf({ input } as Message) !== '' && <span className="truncate text-[13px] text-muted-foreground">{summaryOf({ input } as Message)}</span>}
        </div>
      </div>
      {choices.length === 0 && <p className="text-[13px] text-muted-foreground">Answer it in its terminal.</p>}
      {answer.isError && <p className="text-[13px] text-destructive">{answer.error.message}</p>}
      {choices.length > 0 && (
        <div className={cn(optionList, 'bg-background')}>
          {choices.map((choice, index) => (
            <button key={choice} type="button" disabled={answer.isPending} onClick={() => answer.mutate({ question, choice: index })} className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3.5 py-2 text-left hover:bg-accent disabled:opacity-50">
              <Box isOn={answer.isPending && answer.variables.choice === index} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{choice}</span>
                {described.get(choice) !== undefined && <span className="block text-[13.5px] leading-snug text-muted-foreground">{described.get(choice)}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const noneRefused: readonly RefusedPrompt[] = []

function Composer({ session }: { readonly session: Session }) {
  const directory = useDirectory()
  const box = `session:${session.id}`
  const refused = useQuery(queries.refused(session.id)).data ?? noneRefused
  const [looked, setLooked] = useState(noneRefused)
  useEffect(() => {
    // Another device may have had this prompt back, and sent it again since.
    if (refused.length > 0)
      void pullDrafts().then(() => {
        useDrafts.getState().change(box, (before) => withRefused(before, refused, Date.now()))
        setLooked(refused)
      })
  }, [box, refused])
  const why = useDrafts((state) => JSON.stringify(reasonsOf(state.drafts[box] ?? { text: '', at: 0 }, looked)))
  const reasons = JSON.parse(why) as readonly Reason[]
  const send = useMutation({
    mutationFn: (prompt: string) => sendPrompt(session.id, encodeMentions(prompt, directory), prompt),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['messages', session.id] }),
  })
  const stop = useMutation({ mutationFn: () => read(api.sessions[':id'].stop.$post({ param: { id: session.id } })) })
  const attached = useAttachments(box)
  const submit = () => {
    const text = draftText(box)
    if (text.trim() !== '') send.mutate(text)
  }
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {stop.isError && <p className="px-1 text-xs text-destructive">{stop.error.message}</p>}
      {reasons.map(({ mail: id, reason, text: kept }) => (
        <div key={id} role="alert" className="flex items-start gap-2 px-1 text-xs">
          <p className="min-w-0 flex-1 text-destructive [overflow-wrap:anywhere]">
            {reason}
            {kept !== undefined && <span className="text-muted-foreground"> Your new draft was kept.</span>}
          </p>
          {kept !== undefined && (
            <button type="button" onClick={() => void navigator.clipboard.writeText(kept)} className="shrink-0 font-medium text-foreground hover:underline">
              Copy message
            </button>
          )}
          <button type="button" onClick={() => useDrafts.getState().change(box, (before) => dismissed(before, id))} aria-label="Dismiss" className="shrink-0 text-muted-foreground hover:text-foreground">
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      {send.isSuccess && reasons.length === 0 && send.data.state === 'queued' && isWorking(session) && <p className="px-1 text-xs text-muted-foreground">Sent. It reaches {plainOf(session.title, [])} when its turn ends.</p>}
      <div data-message-card {...attached.zone} className="flex flex-col gap-1 rounded-2xl border border-input bg-card px-3 pt-3 pb-2 shadow-sm focus-within:border-primary/60">
        <MessageBox id="prompt" draft={box} placeholder={`Message ${plainOf(session.title, []) || 'this session'}`} audience={{ session: session.id }} className="min-h-6" attached={attached} />
        <AttachedFiles attached={attached} />
        <div className="flex items-center gap-2">
          <span className="ml-auto" />
          {isWorking(session) && (
            <button type="button" onClick={() => stop.mutate()} title="Stop" className="flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground">
              <Square className="size-3 fill-current" />
              Stop
            </button>
          )}
          <SendButton draft={box} title="Send" className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-30">
            <ArrowUp className="size-4" />
          </SendButton>
        </div>
      </div>
    </form>
  )
}
