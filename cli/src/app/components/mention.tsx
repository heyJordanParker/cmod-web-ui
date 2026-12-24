import { timeLabel } from '@cmodjs/core/references.js'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import { useMemo } from 'react'
import { nameOf, sessionOf, withParents, type Named, type Ref } from '../../shared/mentions.js'
import { besidePlace } from '../../shared/board-place.js'
import type { Session } from '../../shared/schemas.js'
import { boardPlaceKey } from '../lib/board-place.js'
import { AgentTile } from './agent-look.js'
import { useNames } from '../lib/names.js'
import { queries, queryClient } from '../lib/query.js'
import { plainOf, titleOf, wholeOf } from '../lib/text.js'
import { TimeLabel } from './time.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'
import { cn } from '../lib/utils.js'
import { Loading } from './loading.js'

const noSessions: readonly Session[] = []

export const useMentionables = () => {
  const sessions = useQuery(queries.sessions()).data ?? noSessions
  const agents = useQuery(queries.agents()).data?.agents
  return useMemo(() => (agents === undefined ? sessions : withParents(sessions, agents)), [sessions, agents])
}

const noNames: readonly Named[] = []

/** The Board's one directory of names, which a post, the @ list, and a typed name all read. */
export const useDirectory = () => useQuery(queries.names()).data ?? noNames

const chip = 'inline-flex max-w-full items-baseline gap-0.5 whitespace-nowrap rounded bg-primary/12 px-0.5 font-medium text-primary no-underline hover:bg-primary/20'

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
      .then(({ message }) => navigate({ to: '/board', search: (before) => ({ ...besidePlace(location.pathname === '/board' ? before : {}, localStorage.getItem(boardPlaceKey), message.channel), thread: message.id, at: message.id === id ? undefined : id, under: undefined }) }))
      .then(() => message(id))
  }
}

function ThreadCard({ id }: { readonly id: string }) {
  const sessions = useNames()
  const thread = useQuery(queries.thread(id))
  if (thread.data === undefined) return <Loading rows={2} className="w-60" />
  const { message, replies } = thread.data
  const post = [message, ...replies].find((each) => each.id === id)
  const last = replies.at(-1) ?? message
  if (post !== undefined && post.id !== message.id)
    return (
      <span className="flex flex-col gap-1 py-0.5">
        <span className="text-muted-foreground">
          <span className="font-medium text-foreground">{post.author.name}</span> · {timeLabel(post.createdAt)} · #{message.channel}
        </span>
        <span className="line-clamp-3">{wholeOf(post.text, sessions, post.references)}</span>
      </span>
    )
  return (
    <span className="flex flex-col gap-1 py-0.5">
      <span className="font-medium">{titleOf(message.text, sessions, message.references)}</span>
      <span className="text-muted-foreground">
        #{message.channel}
        {message.labels['stage'] === undefined ? '' : ` · ${message.labels['stage']}`} · {replies.length} {replies.length === 1 ? 'reply' : 'replies'} · last {timeLabel(last.createdAt)}
      </span>
    </span>
  )
}

const isMessageId = (id: string) => !id.startsWith('th_') || id.includes('-')

function ThreadChip({ id, label }: { readonly id: string; readonly label?: string | undefined }) {
  const sessions = useNames()
  const isLabeled = label !== undefined && label !== id
  const found = useQuery({ ...queries.post(id), enabled: !isLabeled || isMessageId(id) }).data ?? undefined
  const open = useOpenReference()
  const post = found === undefined || found.thread.id === id ? undefined : found.post
  const title =
    post !== undefined
      ? `${post.author.name}: ${titleOf(post.text, sessions, post.references)}`
      : isLabeled
        ? titleOf(label, sessions)
        : found === undefined
          ? undefined
          : titleOf(found.thread.text, sessions, found.thread.references)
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
            data-written={`@${id}`}
            className={cn(chip, 'max-w-[min(20rem,100%)]')}
          />
        }
      >
        <span className="truncate">{title ?? id}</span>
      </TooltipTrigger>
      <TooltipPopup side="top" align="start" className="max-w-96 text-[13px]">
        <ThreadCard id={id} />
      </TooltipPopup>
    </Tooltip>
  )
}

export function Reference({ kind, id, label }: Ref) {
  const sessions = useNames()
  if (kind === 'time') return <TimeLabel at={id} written={`@time:${id}`} icon={<Clock className="size-3 self-center" />} className={chip} />
  if (kind === 'person') return <span data-written="@[person]" className={chip}>{label ?? id}</span>
  if (kind === 'thread') return <ThreadChip id={id} label={label} />
  if (kind === 'channel')
    return (
      <Link to="/board" search={{ channel: id }} data-written={`@channel:${id}`} className={chip}>
        {id}
      </Link>
    )
  if (kind === 'project') {
    const [owner, name] = id.split('/')
    if (owner === undefined || name === undefined) return <span className={chip}>{id}</span>
    return (
      <Link to="/projects/$owner/$name" params={{ owner, name }} data-written={`@project:${id}`} className={chip} title={id}>
        {name}
      </Link>
    )
  }
  const session = sessionOf(id, sessions)
  if (session === undefined) return <span data-written={`@[person+${id}]`} className={chip}><AgentTile id={id} size="chip" className="mr-0.5 self-center" />{label ?? nameOf(id, sessions)}</span>
  return (
    <Link to="/sessions/$id" params={{ id: session.id }} data-written={`@[person+${id}]`} className={chip}>
      <AgentTile id={id} size="chip" className="mr-0.5 self-center" />
      {plainOf(session.title, [])}
    </Link>
  )
}
