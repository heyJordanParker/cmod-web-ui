import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { Header } from '../components/shell.js'
import { Age } from '../components/time.js'
import { tabLook } from '../lib/tabs.js'
import { cn } from '../lib/utils.js'
import { changesRoute } from '../router.js'
import recorded from './changes.json'

type Metric = 'turns' | 'cost' | 'costTurn' | 'tokens' | 'minutesTurn'
type Side = Readonly<Record<Metric, number>>
type Range = readonly [number, number]
type Agent = { readonly agent: string; readonly name: string; readonly before: Side; readonly after: Side; readonly usual: Readonly<Record<Metric, Range>> | null; readonly starts?: readonly (readonly [string, number, number, Range])[] }
type Measured = { readonly before: number; readonly after: number; readonly usual: Range }
type Tasks = Readonly<Record<'finished' | 'cost' | 'tokens' | 'minutes', Measured>>
type Marked = { readonly sha: string; readonly title: string; readonly at: number }
type Compared = Marked & { readonly files: readonly string[]; readonly hours: number; readonly agents: readonly Agent[]; readonly more: number; readonly others: readonly Marked[]; readonly tasks?: Tasks; readonly split?: { readonly ranTheFile: number; readonly byTime: number; readonly neverRanIt: number } }
type Hour = { readonly at: number; readonly cost: number; readonly tasks: number }

const { changes, hours } = recorded as unknown as { readonly changes: readonly (Marked & Partial<Compared>)[]; readonly hours: readonly Hour[] }

const dollars = (value: number) => `$${value >= 10 || value === 0 ? Math.round(value) : value.toFixed(2)}`
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
const plain = (value: number) => (value >= 10 ? String(Math.round(value)) : value.toFixed(1))
const minutes = (value: number) => `${plain(value)} min`

/** "$8–50", "29–174M", and "14–82 min" name their unit once. */
const rangeOf = (least: string, most: string) => {
  const unit = /[^\d.]*$/.exec(most)?.[0] ?? ''
  return `${least.endsWith(unit) ? least.slice(0, least.length - unit.length) : least}–${most.replace('$', '')}`
}

const moreOrLess = (by: number) => `${dollars(Math.abs(by))} ${by < 0 ? 'less' : 'more'} an hour`
const longFor = (hours: number) => (hours < 1 ? `${Math.max(1, Math.round(hours * 60))} minutes` : `${plain(hours)} hours`)

const isUnusual = (value: number, usual: Range | undefined) => usual !== undefined && (value > usual[1] || value < usual[0])

/** A number outside the usual is unusual. One inside it proves nothing, either way. */
function Verdict({ value, usual }: { readonly value: number; readonly usual: Range | undefined }) {
  if (usual === undefined) return null
  return isUnusual(value, usual) ? <span className="text-xs font-medium text-warning">Unusual</span> : <span className="text-xs text-muted-foreground">Unproven</span>
}

/** Before above After, with the lowest and highest of the same hours on the 7 days before. */
function Pair({ label, before, after, show, scale, usual }: { readonly label: string; readonly before: number; readonly after: number; readonly show: (value: number) => string; readonly scale?: number; readonly usual?: Range | undefined }) {
  const peak = scale ?? Math.max(before, after, usual?.[1] ?? 0, 0.0001)
  const line = (name: string, value: number, color: string) => (
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-xs text-muted-foreground">{name}</span>
      <div className="relative h-2 flex-1 rounded-full bg-foreground/5">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${(value / peak) * 100}%` }} />
      </div>
      <span className="w-24 shrink-0 text-right whitespace-nowrap tabular-nums">{show(value)}</span>
    </div>
  )
  return (
    <div className="flex flex-col gap-1 py-2">
      <div className="flex items-baseline gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        <Verdict value={after} usual={usual} />
      </div>
      {line('Before', before, 'bg-foreground/30')}
      {line('After', after, 'bg-primary')}
      {usual !== undefined && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="w-12 shrink-0">Usual</span>
          <div className="relative h-2 flex-1">
            <div className="absolute top-1/2 h-px bg-muted-foreground" style={{ left: `${(usual[0] / peak) * 100}%`, width: `${((usual[1] - usual[0]) / peak) * 100}%` }} />
            {usual.map((edge, index) => <div key={index} className="absolute top-0 h-2 w-px bg-muted-foreground" style={{ left: `${(edge / peak) * 100}%` }} />)}
          </div>
          <span className="w-24 shrink-0 text-right whitespace-nowrap tabular-nums">{rangeOf(show(usual[0]), show(usual[1]))}</span>
        </div>
      )}
    </div>
  )
}

function Card({ title, note, children }: { readonly title: ReactNode; readonly note?: ReactNode; readonly children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3 text-[13px]">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {note}
      </div>
      {children}
    </section>
  )
}

function AgentCard({ agent, isOpen }: { readonly agent: Agent; readonly isOpen: boolean }) {
  const [isAll, setAll] = useState(isOpen)
  const { before, after, starts, usual } = agent
  const by = after.cost - before.cost
  return (
    <Card title={agent.name} note={<span className="text-muted-foreground tabular-nums">{moreOrLess(by)}</span>}>
      <Pair label="Cost an hour" before={before.cost} after={after.cost} usual={usual?.cost} show={dollars} />
      {isAll && (
        <>
          <Pair label="Turns an hour" before={before.turns} after={after.turns} usual={usual?.turns} show={plain} />
          <Pair label="Cost of a turn" before={before.costTurn} after={after.costTurn} usual={usual?.costTurn} show={dollars} />
          <Pair label="Tokens an hour" before={before.tokens} after={after.tokens} usual={usual?.tokens} show={(value) => compact.format(value)} />
          <Pair label="Time of a turn" before={before.minutesTurn} after={after.minutesTurn} usual={usual?.minutesTurn} show={minutes} />
          {starts !== undefined && (
            <div className="mt-2 flex flex-col border-t border-border pt-3">
              <h3 className="text-xs font-medium text-muted-foreground/70 uppercase">Cost an hour, by what started its turns</h3>
              {starts.map(([label, was, is, range]) => <Pair key={label} label={label} before={was} after={is} usual={range} show={dollars} scale={Math.max(...starts.flatMap(([, one, other, [, most]]) => [one, other, most]))} />)}
            </div>
          )}
        </>
      )}
      <button type="button" onClick={() => setAll(!isAll)} className="self-start py-1 text-[13px] text-primary hover:underline">
        {isAll ? 'Show less' : 'Show turns, tokens, and time'}
      </button>
    </Card>
  )
}

function Comparison({ change }: { readonly change: Compared }) {
  const first = change.agents.find((agent) => isUnusual(agent.after.cost, agent.usual?.cost))
  const cause = first?.starts?.[0]
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold text-balance">{change.title.charAt(0).toUpperCase() + change.title.slice(1)}</h1>
        <p className="text-[13px] text-muted-foreground">
          <span className="font-mono">{change.sha}</span> · <Age at={new Date(change.at).toISOString()} /> · {longFor(change.hours)} before it, and as long after
        </p>
        <p className="text-[13px] text-muted-foreground">Usual is the lowest and the highest of the same hours on the 7 days before. A number outside it is unusual. One inside it is unproven, because it can be chance.</p>
        <p className="pt-2 text-[15px]">
          {first === undefined && 'What each agent cost is unproven.'}
          {first !== undefined && `${first.name} cost ${moreOrLess(first.after.cost - first.before.cost)}, which is unusual.`}
          {cause !== undefined && ` ${dollars(cause[2] - cause[1])} of that came from turns started by ${cause[0].charAt(0).toLowerCase() + cause[0].slice(1)}.`}
        </p>
      </div>
      {change.tasks !== undefined && (
        <Card title="A finished task" note={<span className="text-muted-foreground">{change.tasks.finished.before} finished before, {change.tasks.finished.after} after</span>}>
          <Pair label="Cost" {...change.tasks.cost} show={dollars} />
          <Pair label="Tokens" {...change.tasks.tokens} show={(value) => compact.format(value)} />
          <Pair label="Time agents worked" {...change.tasks.minutes} show={minutes} />
        </Card>
      )}
      {change.agents.map((agent, index) => <AgentCard key={agent.agent} agent={agent} isOpen={index === 0} />)}
      {change.agents.length === 0 && <p className="text-muted-foreground">No agent worked on both sides of this change yet.</p>}
      {change.more > 0 && <p className="text-[13px] text-muted-foreground">{change.more} more agents changed less than these.</p>}
      {change.split !== undefined && (
        <Card title="How turns were split">
          <dl className="flex flex-col">
            {([['By what the agent ran', change.split.ranTheFile], ['By time, because what it ran is not recorded', change.split.byTime], ['Left out, because the agent never ran the change', change.split.neverRanIt]] as const).map(([label, count]) => (
              <div key={label} className="flex gap-3 py-1.5">
                <dt className="min-w-0 flex-1">{label}</dt>
                <dd className="shrink-0 tabular-nums">{count.toLocaleString('en-US')}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {change.others.length > 0 && (
        <Card title="Other changes in these hours" note={<span className="text-muted-foreground">One of them can be the cause too</span>}>
          <ul className="flex flex-col">
            {change.others.map((other) => (
              <li key={other.sha} className="flex gap-3 py-1.5">
                <span className="min-w-0 flex-1">{other.title}</span>
                <span className="shrink-0 text-muted-foreground"><Age at={new Date(other.at).toISOString()} /></span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title="Files it changed">
        <ul className="font-mono text-xs text-muted-foreground">{change.files.map((file) => <li key={file} className="py-0.5 break-all">{file}</li>)}</ul>
      </Card>
    </>
  )
}

const periods = [['day', '24 hours', 24], ['days', '3 days', 72], ['week', '7 days', 168]] as const

type Point = { readonly at: number; readonly until: number; readonly value: number | undefined; readonly note: string; readonly marks: number }

const hourMs = 3_600_000
const when = (at: number) => new Date(at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** Datadog's graph with a mark for each deploy. A press on a time shows the changes made in it. */
function Line({ title, points, picked, onPick }: { readonly title: string; readonly points: readonly Point[]; readonly picked: Point | undefined; readonly onPick: (point: Point | undefined) => void }) {
  const [over, setOver] = useState<number>()
  const top = Math.max(...points.map(({ value }) => value ?? 0)) * 1.08
  const x = (index: number) => ((index + 0.5) / points.length) * 100
  const y = (value: number) => 100 - (value / top) * 100
  const known = points.flatMap(({ value }, index) => (value === undefined ? [] : [[x(index), y(value)] as const]))
  const path = known.map(([left, down], index) => `${index === 0 ? 'M' : 'L'}${left} ${down}`).join('')
  const chosen = points.findIndex((point) => point.at === picked?.at && point.until === picked.until)
  const shown = over ?? (chosen < 0 ? points.length - 1 : chosen)
  const point = points[shown]
  const indexAt = (event: { readonly clientX: number; readonly currentTarget: Element }) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.min(points.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * points.length)))
  }
  const ticks = [0, 1, 2, 3].map((part) => points[Math.floor((part * points.length) / 4)])
  if (point === undefined) return null
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-3 text-[13px]">
        <h2 className="mr-auto font-medium">{title}</h2>
        <span className="font-semibold tabular-nums">{point.value === undefined ? 'None finished' : dollars(point.value)}</span>
        <span className="text-muted-foreground tabular-nums">{when(point.at)}{point.note}</span>
      </div>
      <div data-plot className="relative cursor-pointer touch-pan-y" onPointerMove={(event) => setOver(indexAt(event))} onPointerLeave={() => setOver(undefined)} onClick={(event) => { const index = indexAt(event); onPick(index === chosen ? undefined : points[index]) }}>
        <div className="relative h-32 border-b border-border">
          <span className="absolute top-0 left-0 text-xs text-muted-foreground/70 tabular-nums">{dollars(top / 1.08)}</span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full text-primary" aria-hidden>
            <path d={`${path}L${known.at(-1)?.[0] ?? 0} 100L${known[0]?.[0] ?? 0} 100Z`} fill="currentColor" opacity={0.1} />
            <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {(over !== undefined || chosen >= 0) && <div className="absolute inset-y-0 w-px bg-foreground/50" style={{ left: `${x(shown)}%` }} />}
          {(over !== undefined || chosen >= 0) && point.value !== undefined && <div className="absolute size-2 -translate-1/2 rounded-full bg-primary ring-2 ring-card" style={{ left: `${x(shown)}%`, top: `${y(point.value)}%` }} />}
        </div>
        <div className="relative h-4">
          {points.map(({ at, marks }, index) => marks > 0 && <div key={at} className={cn('absolute top-1 h-2.5 w-0.5 rounded-full', index === shown && (over !== undefined || chosen >= 0) ? 'bg-foreground' : 'bg-muted-foreground/60')} style={{ left: `${x(index)}%` }} />)}
        </div>
      </div>
      <div className="flex text-xs text-muted-foreground/70">{ticks.map((tick) => tick !== undefined && <span key={tick.at} className="flex-1 truncate">{when(tick.at)}</span>)}</div>
    </section>
  )
}

function pointsOf(from: readonly Hour[], size: number): { readonly spent: readonly Point[]; readonly finished: readonly Point[] } {
  const groups = Array.from({ length: Math.ceil(from.length / size) }, (_, index) => from.slice(index * size, index * size + size))
  const spent = from.map(({ at, cost }) => { const marks = marksIn(at, at + hourMs); return { at, until: at + hourMs, value: cost, marks, note: noteOf(marks) } })
  const finished = groups.map((group) => {
    const [at, until] = [group[0]!.at, group.at(-1)!.at + hourMs]
    const tasks = group.reduce((sum, hour) => sum + hour.tasks, 0)
    const marks = marksIn(at, until)
    return { at, until, value: tasks === 0 ? undefined : group.reduce((sum, hour) => sum + hour.cost, 0) / tasks, marks, note: `, ${tasks} finished` }
  })
  return { spent, finished }
}

const marksIn = (from: number, until: number) => changes.filter(({ at }) => at >= from && at < until).length
const noteOf = (marks: number) => (marks === 0 ? '' : `, ${marks} ${marks === 1 ? 'change' : 'changes'}`)

export function ChangesScreen() {
  const { change: chosen, period, hour, span } = changesRoute.useSearch()
  const navigate = changesRoute.useNavigate()
  const change = changes.find((each) => each.sha === chosen)
  const [, , count] = periods.find(([key]) => key === period) ?? periods[1]
  const shownHours = hours.slice(-count)
  const { spent, finished } = pointsOf(shownHours, count === 24 ? 3 : count === 72 ? 6 : 24)
  const point = [...spent, ...finished].find((each) => each.at === hour && each.until - each.at === (span ?? 1) * hourMs)
  const from = point?.at ?? shownHours[0]?.at ?? 0
  const until = point?.until ?? Number.POSITIVE_INFINITY
  const listed = changes.filter((each) => each.at >= from && each.at < until)
  const pick = (to: Point | undefined) => void navigate({ search: { period, hour: to?.at, span: to === undefined ? undefined : (to.until - to.at) / hourMs }, replace: true })
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <Link to="/usage" search={{}} className={tabLook(false)}>Usage</Link>
        <Link to="/usage/changes" search={{ period }} className={tabLook(true)}>Changes</Link>
      </Header>
      <div key={chosen} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
          {change !== undefined && (
            <>
              <Link to="/usage/changes" search={{ period, hour, span }} className="self-start text-[13px] text-muted-foreground hover:text-foreground">← All changes</Link>
              {change.agents === undefined ? <p className="text-muted-foreground">The prototype holds no numbers for this change. It has them for the newest 20 and for e3af4b2.</p> : <Comparison change={change as Compared} />}
            </>
          )}
          {change === undefined && (
            <>
              <div className="flex rounded-md border border-border p-0.5 self-start">
                {periods.map(([key, label]) => (
                  <button key={key} type="button" onClick={() => void navigate({ search: { period: key }, replace: true })} className={cn('rounded px-2 py-0.5 text-[13px]', period === key ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground')}>{label}</button>
                ))}
              </div>
              <Line title="What all agents cost an hour" points={spent} picked={point} onPick={pick} />
              <Line title="What a finished task cost" points={finished} picked={point} onPick={pick} />
              <div className="flex items-baseline gap-3 pt-2 text-xs text-muted-foreground/70">
                <h2 className="mr-auto font-medium uppercase">{point === undefined ? `${listed.length} changes to our agents` : `${when(point.at)}${noteOf(listed.length) || ', no change'}`}</h2>
                {point !== undefined && <button type="button" onClick={() => pick(undefined)} className="text-[13px] text-primary hover:underline">Show all</button>}
              </div>
              {listed.length > 0 && (
                <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                  {listed.map((each) => (
                    <li key={each.sha}>
                      <Link to="/usage/changes" search={{ period, hour, span, change: each.sha }} data-change={each.sha} className="flex gap-3 px-4 py-3 hover:bg-accent/50">
                        <span className="min-w-0 flex-1">{each.title.charAt(0).toUpperCase() + each.title.slice(1)}</span>
                        <span className="shrink-0 text-xs text-muted-foreground"><Age at={new Date(each.at).toISOString()} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
