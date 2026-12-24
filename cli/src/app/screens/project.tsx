import { AgentTile } from '../components/agent-look.js'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useMentionables } from '../components/mention.js'
import { Header } from '../components/shell.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from '../components/ui/tooltip.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { Age } from '../components/time.js'
import { cn } from '../lib/utils.js'
import { projectRoute } from '../router.js'
import { ProjectTabs } from './project-board.js'
import { isBlocked } from '../../shared/blockers.js'
import type { Cost } from '../../shared/project.js'
import type { FoundRef } from '../../shared/mentions.js'
import { plainOf, titleOf } from '../lib/text.js'
import { Loading } from '../components/loading.js'

const minutesShown = 60

const tasksShown = 12

const short = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n))

const lengthOf = (ms: number) => {
  const minutes = Math.round(ms / 60_000)
  return minutes < 1 ? 'under 1m' : minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** What one took, or `none` once a read that covers it found nothing. */
const tookOf = (costs: { readonly at: number; readonly of: Readonly<Record<string, Cost>> } | null | undefined, id: string, at: number, none: string) => {
  const cost = costs?.of[id]
  if (cost === undefined) return costs != null && at < costs.at ? none : undefined
  return `${short(cost.tokens)} tokens · ${lengthOf(cost.activeMs)}${cost.shared > 1 ? ` · shared by ${cost.shared} commits` : ''}`
}

const reading = <Loading rows={3} className="py-2" />

function Unreached({ machines }: { readonly machines: readonly string[] }) {
  return machines.length === 0 ? null : <p className="text-xs text-warning">Not reached: {machines.join(', ')}</p>
}

function Tile({ label, value, detail, footer }: { readonly label: string; readonly value: string | undefined; readonly detail: string; readonly footer?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-xl border border-border px-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value ?? '–'}</span>
      <span className="truncate text-xs text-muted-foreground/70">{value === undefined ? '\u00a0' : detail}</span>
      {footer}
    </div>
  )
}

function Chart({ title, rows, first, last }: { readonly title: string; readonly rows: readonly { readonly label: string; readonly tokens: number }[]; readonly first: string; readonly last: string }) {
  const top = Math.max(1, ...rows.map((row) => row.tokens))
  return (
    <section className="flex flex-col gap-1.5">
      <div className="flex text-xs text-muted-foreground">
        <span className="flex-1">{title}</span>
        <span>peak {short(top)}</span>
      </div>
      <div className="flex h-20 items-end gap-0.5">
        {rows.map((row, index) => (
          <Tooltip key={`${row.label}-${index}`}>
            <TooltipTrigger render={<div className={cn('min-w-px flex-1 rounded-[1px]', row.tokens === 0 ? 'bg-border' : 'bg-primary')} style={{ height: `${Math.max(2, Math.round((row.tokens / top) * 80))}px` }} />} />
            <TooltipPopup>
              {row.label} · {short(row.tokens)} tokens
            </TooltipPopup>
          </Tooltip>
        ))}
      </div>
      <div className="flex text-xs text-muted-foreground/70">
        <span className="flex-1">{first}</span>
        <span>{last}</span>
      </div>
    </section>
  )
}

function Line({ title, references, detail, at, to }: { readonly title: string; readonly references?: readonly FoundRef[] | undefined; readonly detail: string; readonly at: string; readonly to?: { readonly thread: string; readonly channel: string } }) {
  const sessions = useMentionables()
  const body = (
    <>
      <span className="truncate">{titleOf(title, sessions, references)}</span>
      <span className="flex gap-2 text-xs text-muted-foreground/70">
        <span className="min-w-0 flex-1 truncate">{detail}</span>
        <span className="shrink-0">
          <Age at={at} />
        </span>
      </span>
    </>
  )
  return to === undefined ? (
    <li className="flex flex-col gap-0.5 border-b border-border py-1.5">{body}</li>
  ) : (
    <li className="border-b border-border">
      <Link to="/board" search={{ channel: to.channel, thread: to.thread }} className="flex flex-col gap-0.5 py-1.5 hover:bg-accent/50">
        {body}
      </Link>
    </li>
  )
}

function Heading({ title, count }: { readonly title: string; readonly count?: number }) {
  return (
    <h2 className="flex gap-2 pt-4 pb-1 text-xs font-semibold text-muted-foreground">
      {title}
      {count !== undefined && <span className="font-normal text-muted-foreground/70">{count}</span>}
    </h2>
  )
}

export function ProjectScreen() {
  const { owner, name } = projectRoute.useParams()
  const project = useShown(queries.project(owner, name))
  const agents = useShown(queries.projectAgents(owner, name))
  const tokens = useShown(queries.projectTokens(owner, name))
  const commits = useShown(queries.projectCommits(owner, name))
  const work = useShown(queries.projectWork(owner, name))
  const took = useShown(queries.projectCosts(owner, name))
  const now = Date.now()
  const lastHour = (() => {
    if (tokens.data === undefined) return undefined
    const byMinute = new Map(tokens.data.minutes.map((row) => [Math.floor(row.at / 60_000), row]))
    const start = Math.floor((now - minutesShown * 60_000) / 60_000)
    return Array.from({ length: minutesShown }, (_, index) => byMinute.get(start + index + 1) ?? { label: new Date((start + index + 1) * 60_000).toTimeString().slice(0, 5), tokens: 0 })
  })()
  const hourTokens = lastHour?.reduce((sum, row) => sum + row.tokens, 0)
  const todayTokens = tokens.data?.hours.reduce((sum, row) => sum + row.tokens, 0)
  const blocked = work.data?.tasks.filter((task) => isBlocked(task.task)).length ?? 0
  const failure = project.error ?? agents.error ?? tokens.error ?? commits.error ?? work.error ?? took.error
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="truncate font-semibold">{name}</h1>
      </Header>
      <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-4">
        <ProjectTabs owner={owner} name={name} on="overview" />
        {agents.data?.running.map((session) => (
          <Link key={session.id} to="/sessions/$id" params={{ id: session.id }} className="flex max-w-48 items-center gap-1.5 border-b-2 border-transparent px-2 py-2 text-[13px] text-muted-foreground hover:text-foreground">
            <AgentTile id={session.id} size="chip" />
            <span className="truncate">{plainOf(session.title, [])}</span>
          </Link>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 md:px-8">
          {failure !== null && <p className="text-xs text-destructive">{failure.message}</p>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Agents running" value={agents.data === undefined ? undefined : String(agents.data.running.length)} detail={agents.data?.running.slice(0, 2).map((session) => plainOf(session.title, [])).join(', ') ?? ''} footer={<Unreached machines={agents.data?.unreached ?? []} />} />
            <Tile label="Last hour" value={hourTokens === undefined ? undefined : short(hourTokens)} detail={`${short(Math.round((hourTokens ?? 0) / minutesShown))} tokens a minute`} />
            <Tile label="Today" value={todayTokens === undefined ? undefined : short(todayTokens)} detail={`tokens over ${tokens.data?.hours.length ?? 0} hours`} />
            <Tile label="Open tasks" value={work.data === undefined ? undefined : String(work.data.tasks.length)} detail={`${blocked} blocked`} footer={<Unreached machines={work.data?.unreached ?? []} />} />
          </div>
          {lastHour === undefined || tokens.data === undefined ? (
            reading
          ) : (
            <>
              <Chart title="Tokens per minute, last hour" rows={lastHour} first="60m ago" last="now" />
              <Chart title="Tokens per hour, today" rows={tokens.data.hours} first={tokens.data.hours[0]?.label ?? ''} last={tokens.data.hours.at(-1)?.label ?? ''} />
            </>
          )}
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="min-w-0">
              <Heading title="Goals" {...(work.data === undefined ? {} : { count: work.data.goals.length })} />
              {work.data === undefined ? reading : <ul>{work.data.goals.map(({ message }) => <Line key={message.id} title={message.text} references={message.references} detail={message.labels['status'] ?? ''} at={message.createdAt} to={{ channel: message.channel, thread: message.id }} />)}</ul>}
              <Heading title="Current work" {...(work.data === undefined ? {} : { count: work.data.tasks.length })} />
              {work.data === undefined ? (
                reading
              ) : (
                <ul>
                  {work.data.tasks.slice(0, tasksShown).map((task) => (
                    <Line key={task.id} title={task.text} references={task.references} detail={[task.labels['stage'], isBlocked(task.task) ? 'blocked' : task.task?.state].filter(Boolean).join(' · ')} at={task.createdAt} to={{ channel: task.channel, thread: task.id }} />
                  ))}
                </ul>
              )}
            </div>
            <div className="min-w-0">
              <Heading title="Latest commits" />
              {commits.data === undefined ? reading : <ul>{commits.data.map((commit) => <Line key={commit.hash} title={commit.subject} detail={[tookOf(took.data?.commits, commit.hash, commit.at, 'no session'), commit.hash, commit.checkout].filter(Boolean).join(' · ')} at={new Date(commit.at).toISOString()} />)}</ul>}
              {project.data !== undefined && <p className="pt-2 text-xs text-muted-foreground/70">{project.data.checkouts.length === 1 ? '1 checkout' : `${project.data.checkouts.length} checkouts`} on this machine</p>}
              <Heading title="Finished tasks" />
              {took.data === undefined ? reading : <ul>{took.data.finished.map(({ message, at }) => <Line key={message.id} title={message.text} references={message.references} detail={tookOf(took.data?.tasks, message.id, Date.parse(at), 'no work recorded') ?? ''} at={at} to={{ channel: message.channel, thread: message.id }} />)}</ul>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
