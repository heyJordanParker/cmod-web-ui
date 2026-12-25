import { Part, PlainLines } from '../components/part.js'
import { plainThreads } from '../../shared/plain.js'
import { AgentTile } from '../components/agent-look.js'
import { Link, useNavigate } from '@tanstack/react-router'
import { CircleCheck, CircleDashed, CircleDot, CircleSlash, Hand } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Header } from '../components/shell.js'
import { useNames } from '../lib/names.js'
import { useShown } from '../lib/pending.js'
import { useRowMotion } from '../lib/row-motion.js'
import { useScreenMotion } from '../lib/screen-motion.js'
import { queries, queryClient } from '../lib/query.js'
import { plainOf, titleOf } from '../lib/text.js'
import { tabLook } from '../lib/tabs.js'
import { Age } from '../components/time.js'
import { cn } from '../lib/utils.js'
import { projectBoardRoute } from '../router.js'
import { isBlocked, isWaitingOnYou, type Blocker } from '../../shared/blockers.js'
import { columnsOf, stageOf, stages, startedStages, type Finished } from '../../shared/project-board.js'
import type { BoardMessage } from '../../shared/board.js'
import { sessionOf } from '../../shared/mentions.js'
import { PriorityMenu } from '../components/priority.js'
import { OpenThread } from './thread.js'

const columns = [...stages, 'done'] as const

const titleIn = ({ text, references }: Pick<BoardMessage, 'text' | 'references'>, names: ReturnType<typeof useNames>) => titleOf(text, names, references)

const nameOfStage = (stage: string) => stage.charAt(0).toUpperCase() + stage.slice(1)

export function ProjectTabs({ owner, name, on }: { readonly owner: string; readonly name: string; readonly on: 'overview' | 'board' }) {
  return (
    <>
      <Link to="/projects/$owner/$name" params={{ owner, name }} className={tabLook(on === 'overview')}>Overview</Link>
      <Link to="/projects/$owner/$name/board" params={{ owner, name }} className={tabLook(on === 'board')}>Board</Link>
    </>
  )
}

function useNameOf() {
  const sessions = useNames()
  return (actor: string) => (actor === 'person' ? 'Jordan' : plainOf(sessionOf(actor.replace(/^person\+/, ''), sessions)?.title ?? 'an agent', []))
}

function ThreadTitle({ id }: { readonly id: string }) {
  const post = useShown(queries.post(id))
  const names = useNames()
  return <>{post.data == null ? 'another thread' : titleIn(post.data.post, names)}</>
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
        {first === undefined ? plainOf(task.blocked?.reason ?? '', names) : first.kind === 'agent' ? `Waits on ${nameOf(first.agent)}` : first.kind === 'check' ? 'Waits on a check' : first.kind === 'person' ? '' : <>Waits on “<ThreadTitle id={first.kind === 'thread' ? first.thread : first.reply} />”</>}
        {more > 0 && ` and ${more} more`}
      </span>
    </p>
  )
}

function Card({ message, done, isOpen, onOpen }: { readonly message: BoardMessage; readonly done?: Finished | undefined; readonly isOpen: boolean; readonly onOpen: () => void }) {
  const names = useNames()
  const nameOf = useNameOf()
  const task = message.task
  if (task === undefined) return null
  const claim = task.claim?.actor
  const holder = done?.by ?? claim
  const hasStarted = startedStages.has(stageOf(message))
  return (
    <div role="button" tabIndex={0} onClick={(event) => (event.target as HTMLElement).closest('button, [role=menu]') === null && onOpen()} onKeyDown={(event) => event.key === 'Enter' && event.target === event.currentTarget && onOpen()} onPointerEnter={() => void queryClient.prefetchQuery(queries.thread(message.id))} data-open={isOpen} data-card={message.id} className="flex w-full cursor-pointer flex-col gap-2 rounded-lg bg-card p-3 text-left ring-1 ring-border hover:bg-accent data-[open=true]:ring-primary">
      <span className="flex items-start gap-1.5">
        {done === undefined && <PriorityMenu message={message} className="-my-1 -ml-1.5 pointer-coarse:-my-2.5 pointer-coarse:-ml-3" />}
        <span className="line-clamp-3 min-w-0 text-[13px] leading-snug font-medium break-words text-foreground">{titleIn(message, names)}</span>
      </span>
      {done === undefined && isBlocked(task) && <Blocks task={task} />}
      <span className="flex w-full items-center gap-1.5 text-xs text-muted-foreground">
        {done !== undefined ? <CircleCheck className="size-3.5 shrink-0 text-success" aria-label="Done" /> : claim == null && !hasStarted ? null : claim != null ? <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" /> : <CircleDashed className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Not started" />}
        {holder?.startsWith('person+') === true && <AgentTile id={holder.slice('person+'.length)} size="chip" />}
        <span className={cn('min-w-0 flex-1 truncate', (claim != null || done !== undefined) && 'text-foreground')}>{done !== undefined ? nameOf(done.by) : claim != null ? nameOf(claim) : hasStarted ? 'Nobody on it' : ''}</span>
        <span className="shrink-0 tabular-nums"><Age at={done?.at ?? message.createdAt} /></span>
      </span>
    </div>
  )
}

/** One column's cards. They move as rows do when one comes or goes. */
function CardList({ order, children }: { readonly order: string; readonly children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  const isStill = useRef(false)
  useRowMotion(list, order, isStill)
  return (
    <div ref={list} className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-px pb-6 max-md:px-4 max-md:pt-1">
      {children}
    </div>
  )
}

export function ProjectBoardScreen() {
  const { owner, name } = projectBoardRoute.useParams()
  const { thread } = projectBoardRoute.useSearch()
  const navigate = useNavigate()
  const work = useShown(queries.projectWork(owner, name))
  const finished = useShown(queries.projectFinished(owner, name))
  const [shown, setShown] = useState<string>('triage')
  const board = useRef<HTMLDivElement>(null)
  const screens = useScreenMotion(thread)
  const open = (id: string | undefined) => (screens.start(id), void navigate({ to: '/projects/$owner/$name/board', params: { owner, name }, search: id === undefined ? {} : { thread: id } }))
  const inStages = columnsOf((work.data?.tasks ?? []) as readonly BoardMessage[])
  const done = (finished.data ?? []) as readonly Finished[]
  const cardsIn = (stage: (typeof columns)[number]): readonly { readonly message: BoardMessage; readonly done?: Finished }[] => (stage === 'done' ? done.map((each) => ({ message: each.message, done: each })) : inStages[stage].map((message) => ({ message })))
  const failure = work.error ?? finished.error
  const isRead = work.data !== undefined
  useEffect(() => {
    const row = board.current
    if (row === null) return
    const watcher = new IntersectionObserver((seen) => seen.forEach((each) => each.isIntersecting && setShown((each.target as HTMLElement).dataset['stage'] ?? 'triage')), { root: row, threshold: 0.6 })
    for (const column of row.children) watcher.observe(column)
    return () => watcher.disconnect()
  }, [isRead])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.shiftKey || thread === undefined || (event.target as HTMLElement).closest('input, textarea, [contenteditable=true], [role=dialog], [role=menu]') !== null) return
      event.preventDefault()
      open(undefined)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    strip.current?.querySelector('[data-on=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [shown])
  return (
    <div className="relative flex min-h-0 flex-1 overflow-x-clip">
      <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', screens.under)}>
        <Header>
          <h1 className="truncate font-semibold">{name}</h1>
        </Header>
        <nav className="flex shrink-0 gap-1 border-b border-border px-4">
          <ProjectTabs owner={owner} name={name} on="board" />
        </nav>
        {failure !== null && <p className="p-4 text-xs text-destructive">{failure.message}</p>}
        <nav ref={strip} aria-label="Stages" className="flex shrink-0 gap-1 overflow-x-auto px-3 py-2 md:hidden">
          {columns.map((stage) => (
            <button key={stage} type="button" data-on={shown === stage} onClick={() => board.current?.querySelector(`[data-stage=${stage}]`)?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] text-muted-foreground data-[on=true]:bg-foreground/10 data-[on=true]:font-medium data-[on=true]:text-foreground">
              {nameOfStage(stage)} <span className="tabular-nums opacity-60">{cardsIn(stage).length}</span>
            </button>
          ))}
        </nav>
        <div ref={board} className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto md:snap-none md:gap-3 md:px-4">
          {isRead && columns.map((stage) => {
            const cards = cardsIn(stage)
            return (
              <section key={stage} data-stage={stage} data-empty={cards.length === 0} aria-label={nameOfStage(stage)} className="flex min-h-0 w-full shrink-0 snap-start flex-col md:w-auto md:min-w-43 md:flex-1 md:data-[empty=true]:min-w-0 md:data-[empty=true]:flex-none">
                <h2 className="hidden shrink-0 items-baseline gap-2 px-1 pt-4 pb-2 text-[13px] font-semibold md:flex">
                  {nameOfStage(stage)}
                  <span className="font-normal text-muted-foreground tabular-nums">{cards.length}</span>
                </h2>
                <CardList order={cards.map(({ message }) => message.id).join(' ')}>
                  {cards.map(({ message, done: finish }) => <Part key={message.id} name="a card" of={message} plain={() => <PlainLines lines={plainThreads({ threads: [{ message }] })} />}><Card message={message} done={finish} isOpen={thread === message.id} onOpen={() => open(message.id)} /></Part>)}
                  {cards.length === 0 && <p className="py-10 text-center text-[13px] text-muted-foreground md:hidden">Nothing in {nameOfStage(stage)}</p>}
                </CardList>
              </section>
            )
          })}
        </div>
      </div>
      {screens.shown !== undefined && <OpenThread id={screens.shown} onClose={() => open(undefined)} move={screens.move} />}
    </div>
  )
}
