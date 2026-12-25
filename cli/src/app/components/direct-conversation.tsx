import { X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { isUnanswered } from '../../shared/activity.js'
import { answersOf, withoutAnswers } from '../../shared/answers.js'
import type { BoardMessage, ReadMark } from '../../shared/board.js'
import { encodeMentions } from '../../shared/mentions.js'
import { thinkingIn } from '../../shared/statuses.js'
import { useAgentName } from '../lib/directs.js'
import { draftText, useDrafts } from '../lib/drafts.js'
import type { Listed } from '../lib/filters.js'
import { useNames } from '../lib/names.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { useIsGuest } from '../lib/account.js'
import { startThread } from '../lib/send.js'
import { wholeOf } from '../lib/text.js'
import { readPosts } from '../lib/thread-acts.js'
import { canTakeCursor } from '../lib/thread-box.js'
import { cn } from '../lib/utils.js'
import { AgentTile } from './agent-look.js'
import { useQuickAnswers } from './answers.js'
import { AttachedFiles, useAttachments } from './attach.js'
import { isPickingAgent } from './direct-messages.js'
import { useDirectory } from './mention.js'
import { MessageBox } from './message-box.js'
import { SendButton } from './part.js'
import { RoleBadges } from './role-badges.js'

/** The start of a conversation, as Slack draws it. */
export function DirectStart({ agent }: { readonly agent: string }) {
  const name = useAgentName(agent)
  return (
    <div className="flex flex-col gap-2 px-4 pt-10 pb-4 md:px-5">
      <div className="flex items-center gap-3">
        <AgentTile id={agent} size="preview" />
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-lg font-bold">{name}</span>
          <RoleBadges id={agent} />
        </span>
      </div>
      <p className="text-[15px] text-muted-foreground">This conversation is between you and {name}.</p>
    </div>
  )
}

/** The question a message answers, over the box while it is written and over the message once it is sent. */
function Answered({ question, onTakeOff }: { readonly question: BoardMessage; readonly onTakeOff?: () => void }) {
  const names = useNames()
  const name = useAgentName(question.by.actor.replace(/^person\+/, ''))
  return (
    <div data-answers={question.id} className={cn('flex min-w-0 items-center gap-2 border-l-2 border-primary pl-2 text-[13px]', onTakeOff === undefined ? 'my-0.5' : 'mx-2 mt-2')}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-semibold text-primary">{name}</span>
        <span className="truncate text-muted-foreground">{wholeOf(withoutAnswers(question.text).replace(/^@\[person\]\s*/, ''), names)}</span>
      </span>
      {onTakeOff !== undefined && (
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onTakeOff} aria-label="Write about something else" title="Write about something else" className="press flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/8 hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

/** The question a sent message answered. */
export function AnsweredQuestion({ id }: { readonly id: string }) {
  const question = useShown(queries.post(id)).data
  return question === undefined || question === null ? null : <Answered question={question.post} />
}

export type Asked = { readonly asking: BoardMessage | undefined; readonly takeOff: () => void }

/** The question that stands on the box of a conversation: the one that waits longest. One that comes in while the person writes waits for their next message, and one they took off stays off until they come back. */
export function useAsked(channel: string | undefined): Asked {
  const rows = useShown(queries.activity()).data
  const isBlank = useDrafts((state) => (state.drafts[`channel:${channel}`]?.text ?? '').trim() === '')
  const [takenOff, setTakenOff] = useState<{ readonly channel: string | undefined; readonly ids: readonly string[] }>({ channel, ids: [] })
  if (takenOff.channel !== channel) setTakenOff({ channel, ids: [] })
  const off = takenOff.channel === channel ? takenOff.ids : []
  const open = channel === undefined ? [] : (rows ?? []).filter((row) => row.first.channel === channel && row.why === 'question' && row.post.re === null && isUnanswered(row) && !off.includes(row.post.id)).toSorted((a, b) => (a.since ?? '').localeCompare(b.since ?? ''))
  const [begun, setBegun] = useState<{ readonly channel: string | undefined; readonly id: string | undefined } | undefined>(undefined)
  const isBegun = !isBlank && begun !== undefined && begun.channel === channel
  const id = isBegun ? begun.id : open[0]?.post.id
  if (rows !== undefined && !isBegun && (begun?.channel !== channel || begun?.id !== id)) setBegun({ channel, id })
  const asking = open.find((row) => row.post.id === id)?.post
  return { asking, takeOff: () => asking !== undefined && setTakenOff({ channel, ids: [...off, asking.id] }) }
}

/** The box of a conversation. Each message names the question it answers, or none. */
export function DirectComposer({ channel, agent, asked: { asking, takeOff }, onSent }: { readonly channel: string; readonly agent: string; readonly asked: Asked; readonly onSent: () => void }) {
  const box = `channel:${channel}`
  const isEmpty = useDrafts((state) => (state.drafts[box]?.text ?? '') === '')
  const directory = useDirectory()
  const attached = useAttachments(box)
  const name = useAgentName(agent)
  const answers = useMemo(() => (asking === undefined ? [] : answersOf(asking)), [asking])
  const send = (words: string, draft: string | null) => {
    onSent()
    startThread(channel, { text: words }, draft === null ? null : { box, draft }, asking === undefined ? [] : [asking.id]).catch(() => undefined)
  }
  const quick = useQuickAnswers(answers, isEmpty, (picked) => send(picked.text, null))
  return (
    <form
      className="group/box shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5"
      onKeyDownCapture={quick.onKeys}
      onFocus={quick.onFocus}
      onBlur={quick.onBlur}
      onSubmit={(event) => {
        event.preventDefault()
        const text = draftText(box)
        if (text.trim() !== '') send(encodeMentions(text, directory), text)
      }}
      data-draft={box}
    >
      <div data-message-card {...attached.zone} className={cn('flex flex-col rounded-xl border border-input bg-card focus-within:border-primary/60', attached.isOver && 'border-primary bg-primary/5')}>
        {asking !== undefined && <Answered question={asking} onTakeOff={takeOff} />}
        {quick.list}
        <div className="flex flex-col gap-2 p-2">
          <MessageBox draft={box} placeholder={asking === undefined ? `Message ${name}` : 'Answer the question'} audience={{ channel, agent }} isFocusedFirst={canTakeCursor() && !isPickingAgent()} attached={attached} />
          <AttachedFiles attached={attached} />
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs text-muted-foreground/70 pointer-coarse:hidden">{quick.hint}</span>
            <SendButton draft={box} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
              Send
            </SendButton>
          </div>
        </div>
      </div>
    </form>
  )
}

/** The agents working on a message of the conversation now, each once. */
export const thinkingOn = (threads: readonly Listed[]): string[] => thinkingIn(threads.flatMap((each) => each.statuses))

const watchPage = (changed: () => void) => {
  document.addEventListener('visibilitychange', changed)
  return () => document.removeEventListener('visibilitychange', changed)
}

const isPageSeen = () => document.visibilityState === 'visible'

/** Reads the messages of an open conversation while the page is on the screen, and says over which one "New" stands: the first that was unread as the person came to it. */
export function useReadDirect(channel: string | undefined, threads: readonly Listed[], marks: readonly ReadMark[] | undefined): string | undefined {
  const isSeen = useSyncExternalStore(watchPage, isPageSeen)
  const isGuest = useIsGuest()
  const unread = new Set((marks ?? []).filter((mark) => mark.unread > 0 && mark.unreadFrom === mark.thread).map((mark) => mark.thread))
  const fresh = channel === undefined ? [] : threads.flatMap(({ message }) => (unread.has(message.id) ? [message.id] : []))
  const [line, setLine] = useState<{ readonly channel: string; readonly from: string | undefined }>()
  const came = useRef<string>(undefined)
  const isReady = channel !== undefined && marks !== undefined && threads.length > 0
  useEffect(() => {
    if (!isSeen) came.current = undefined
    if (!isReady || !isSeen) return
    if (came.current !== channel) {
      came.current = channel
      setLine({ channel, from: fresh[0] })
    }
    for (const id of fresh) void readPosts(id, [id])
  }, [channel, isReady, isSeen, isGuest, fresh.join()])
  return line?.channel === channel ? line?.from : undefined
}

const nearEnd = 48

/** Keeps the newest message in view while the person is at the end of the conversation, also as pictures load and the box grows. */
export function useAtEnd(scroller: RefObject<HTMLElement | null>, place: string | undefined): () => void {
  const isAtEnd = useRef(true)
  const toEnd = () => {
    isAtEnd.current = true
    if (scroller.current !== null) scroller.current.scrollTop = scroller.current.scrollHeight
  }
  useEffect(() => {
    const element = scroller.current
    if (element === null || place === undefined) return
    toEnd()
    const stay = () => isAtEnd.current && (element.scrollTop = element.scrollHeight)
    const watcher = new ResizeObserver(stay)
    watcher.observe(element)
    for (const child of element.children) watcher.observe(child)
    const keep = () => (isAtEnd.current = element.scrollHeight - element.scrollTop - element.clientHeight < nearEnd)
    element.addEventListener('scroll', keep, { passive: true })
    return () => (watcher.disconnect(), element.removeEventListener('scroll', keep))
  }, [place])
  return toEnd
}
