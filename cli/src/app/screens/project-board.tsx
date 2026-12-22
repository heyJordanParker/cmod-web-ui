import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleDashed, CircleDot, CircleSlash, Hand } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Header } from '../components/shell.js'
import { useNames } from '../lib/names.js'
import { queries, queryClient } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { cn } from '../lib/utils.js'
import { projectBoardRoute } from '../router.js'
import { isBlocked, isWaitingOnYou, type Blocker } from '../../shared/blockers.js'
import type { BoardMessage } from '../../shared/board.js'
import { plainReferences, sessionOf } from '../../shared/mentions.js'
import { OpenThread } from './board.js'

const stages = ['triage', 'backlog', 'todo', 'design', 'review', 'build', 'verify', 'release'] as const

const started: ReadonlySet<string> = new Set(['design', 'review', 'build', 'verify', 'release'])

const nameOfStage = (stage: string) => stage.charAt(0).toUpperCase() + stage.slice(1)

export function ProjectTabs({ owner, name, on }: { readonly owner: string; readonly name: string; readonly on: 'overview' | 'board' }) {
  const look = (isOn: boolean) => cn('border-b-2 px-2 py-2 text-[13px]', isOn ? 'border-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground')
  return (
    <>
      <Link to="/projects/$owner/$name" params={{ owner, name }} className={look(on === 'overview')}>Overview</Link>
      <Link to="/projects/$owner/$name/board" params={{ owner, name }} className={look(on === 'board')}>Board</Link>
    </>
  )
}

function useNameOf() {
  const sessions = useNames()
  return (actor: string) => (actor === 'person' ? 'Jordan' : (sessionOf(actor.replace(/^person\+/, ''), sessions)?.title ?? 'an agent'))
}

function ThreadTitle({ id }: { readonly id: string }) {
  const post = useQuery(queries.post(id))
  const names = useNames()
  return <>{post.data == null ? 'another thread' : plainReferences(post.data.post.text.split('\n')[0] ?? '', names)}</>
}

function Blocks({ task }: { readonly task: NonNullable<BoardMessage['task']> }) {
  const nameOf = useNameOf()
  const names = useNames()
  const first: Blocker | undefined = task.blockedBy[0]
  const more = task.blockedBy.length - 1
  if (isWaitingOnYou(task))
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-needs">
        <Hand className="size-3.5 shrink-0" />Waiting on you
      </p>
    )
  return (
    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
      <CircleSlash className="mt-px size-3.5 shrink-0 text-destructive" aria-label="Blocked" />
      <span className="line-clamp-2 min-w-0 break-words">
        {first === undefined ? plainReferences(task.blocked?.reason ?? '', names) : first.kind === 'agent' ? `Waits on ${nameOf(first.agent)}` : first.kind === 'check' ? 'Waits on a check' : first.kind === 'person' ? '' : <>Waits on “<ThreadTitle id={first.kind === 'thread' ? first.thread : first.reply} />”</>}
        {more > 0 && ` and ${more} more`}
      </span>
    </p>
  )
}

function Card({ message, isOpen, onOpen }: { readonly message: BoardMessage; readonly isOpen: boolean; readonly onOpen: () => void }) {
  const names = useNames()
  const nameOf = useNameOf()
  const task = message.task
  if (task === undefined) return null
  const claim = task.claim?.actor
  const hasStarted = started.has(message.labels['stage'] ?? '')
  return (
    <button type="button" onClick={onOpen} onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(message.id))} data-open={isOpen} className="flex w-full flex-col gap-2 rounded-lg bg-card p-3 text-left ring-1 ring-border hover:bg-accent data-[open=true]:ring-primary">
      <span className="line-clamp-3 text-[13px] leading-snug font-medium break-words text-foreground">{plainReferences(message.text.split('\n')[0] ?? '', names)}</span>
      {isBlocked(task) && <Blocks task={task} />}
      <span className="flex w-full items-center gap-1.5 text-xs text-muted-foreground">
        {claim == null && !hasStarted ? null : claim != null ? <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" /> : <CircleDashed className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Not started" />}
        <span className={cn('min-w-0 flex-1 truncate', claim != null && 'text-foreground')}>{claim != null ? nameOf(claim) : hasStarted ? 'Nobody on it' : ''}</span>
        <span className="shrink-0 tabular-nums">{ago(message.createdAt)}</span>
      </span>
    </button>
  )
}

const rank = (message: BoardMessage) => (isWaitingOnYou(message.task) ? 0 : message.task?.claim != null ? 1 : 2)

export function ProjectBoardScreen() {
  const { owner, name } = projectBoardRoute.useParams()
  const { thread } = projectBoardRoute.useSearch()
  const navigate = useNavigate()
  const work = useQuery(queries.projectWork(owner, name))
  const [shown, setShown] = useState<string>('triage')
  const columns = useRef<HTMLDivElement>(null)
  const open = (id: string | undefined) => void navigate({ to: '/projects/$owner/$name/board', params: { owner, name }, search: id === undefined ? {} : { thread: id } })
  const tasks = (work.data?.tasks ?? []) as readonly BoardMessage[]
  const inStage = (stage: string) => tasks.filter((task) => task.labels['stage'] === stage).sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt))
  const isRead = work.data !== undefined
  useEffect(() => {
    const board = columns.current
    if (board === null) return
    const watcher = new IntersectionObserver((seen) => seen.forEach((each) => each.isIntersecting && setShown((each.target as HTMLElement).dataset['stage'] ?? 'triage')), { root: board, threshold: 0.6 })
    for (const column of board.children) watcher.observe(column)
    return () => watcher.disconnect()
  }, [isRead])
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    strip.current?.querySelector('[data-on=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [shown])
  return (
    <div className="flex min-h-0 flex-1">
      <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', thread !== undefined && 'max-lg:hidden')}>
        <Header>
          <h1 className="truncate font-semibold">{name}</h1>
        </Header>
        <nav className="flex shrink-0 gap-1 border-b border-border px-4">
          <ProjectTabs owner={owner} name={name} on="board" />
        </nav>
        {work.error !== null && <p className="p-4 text-xs text-destructive">{work.error.message}</p>}
        <nav ref={strip} aria-label="Stages" className="flex shrink-0 gap-1 overflow-x-auto px-3 py-2 md:hidden">
          {stages.map((stage) => (
            <button key={stage} type="button" data-on={shown === stage} onClick={() => columns.current?.querySelector(`[data-stage=${stage}]`)?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] text-muted-foreground data-[on=true]:bg-foreground/10 data-[on=true]:font-medium data-[on=true]:text-foreground">
              {nameOfStage(stage)} <span className="tabular-nums opacity-60">{inStage(stage).length}</span>
            </button>
          ))}
        </nav>
        <div ref={columns} className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto md:snap-none md:gap-3 md:px-4">
          {isRead && stages.map((stage) => {
            const cards = inStage(stage)
            return (
              <section key={stage} data-stage={stage} data-empty={cards.length === 0} aria-label={nameOfStage(stage)} className="flex min-h-0 w-full shrink-0 snap-start flex-col md:w-auto md:min-w-46 md:flex-1 md:data-[empty=true]:min-w-0 md:data-[empty=true]:flex-none">
                <h2 className="hidden shrink-0 items-baseline gap-2 px-1 pt-4 pb-2 text-[13px] font-semibold md:flex">
                  {nameOfStage(stage)}
                  <span className="font-normal text-muted-foreground tabular-nums">{cards.length}</span>
                </h2>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-px pb-6 max-md:px-4 max-md:pt-1">
                  {cards.map((message) => <Card key={message.id} message={message} isOpen={thread === message.id} onOpen={() => open(message.id)} />)}
                  {cards.length === 0 && <p className="py-10 text-center text-[13px] text-muted-foreground md:hidden">Nothing in {nameOfStage(stage)}</p>}
                </div>
              </section>
            )
          })}
        </div>
      </div>
      {thread !== undefined && <OpenThread id={thread} onClose={() => open(undefined)} />}
    </div>
  )
}
