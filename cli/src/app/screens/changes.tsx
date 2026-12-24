import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { Header } from '../components/shell.js'
import { Age } from '../components/time.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { tabLook } from '../lib/tabs.js'
import { cn } from '../lib/utils.js'
import { changesRoute } from '../router.js'
import recorded from './changes.json'

type Side = { readonly turns: number; readonly cost: number; readonly costTurn: number; readonly tokensTurn: number; readonly minutesTurn: number }
type Agent = { readonly agent: string; readonly name: string; readonly before: Side; readonly after: Side; readonly starts?: readonly (readonly [string, number, number])[] }
type Tasks = { readonly count: number; readonly cost: number; readonly tokens: number; readonly minutes: number }
type Change = { readonly sha: string; readonly title: string; readonly at: number; readonly hours: number; readonly rise: number; readonly files: readonly string[]; readonly agents: readonly Agent[]; readonly more: number; readonly tasks: { readonly before: Tasks; readonly after: Tasks; readonly both: number } | null; readonly others: readonly { readonly sha: string; readonly title: string; readonly at: number }[] }

const changes = recorded as unknown as readonly Change[]

const dollars = (value: number) => `$${value >= 10 ? Math.round(value) : value.toFixed(2)}`
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
const plain = (value: number) => (value >= 10 ? String(Math.round(value)) : value.toFixed(1))
const minutes = (value: number) => `${plain(value)} min`

const moreOrLess = (by: number) => `${dollars(Math.abs(by))} ${by < 0 ? 'less' : 'more'} an hour`
const riseColor = (by: number) => (by > 5 ? 'text-warning' : by < -5 ? 'text-working' : 'text-muted-foreground')
const shortest = 1
const longFor = (hours: number) => (hours < 1 ? `${Math.max(1, Math.round(hours * 60))} minutes` : `${plain(hours)} hours`)

function Pair({ label, before, after, show, scale }: { readonly scale?: number; readonly label: string; readonly before: number; readonly after: number; readonly show: (value: number) => string }) {
  const peak = scale ?? Math.max(before, after, 0.0001)
  const line = (name: string, value: number, color: string) => (
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-xs text-muted-foreground">{name}</span>
      <div className="h-2 flex-1 rounded-full bg-foreground/5">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${(value / peak) * 100}%` }} />
      </div>
      <span className="w-16 shrink-0 text-right tabular-nums">{show(value)}</span>
    </div>
  )
  return (
    <div className="flex flex-col gap-1 py-2">
      <span className="text-[13px] font-medium">{label}</span>
      {line('Before', before, 'bg-foreground/30')}
      {line('After', after, 'bg-primary')}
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
  const { before, after, starts } = agent
  const by = after.cost - before.cost
  return (
    <Card title={agent.name} note={<span className={cn('tabular-nums', riseColor(by))}>{moreOrLess(by)}</span>}>
      <Pair label="Cost an hour" before={before.cost} after={after.cost} show={dollars} />
      {isAll && (
        <>
          <Pair label="Turns an hour" before={before.turns} after={after.turns} show={plain} />
          <Pair label="Cost of a turn" before={before.costTurn} after={after.costTurn} show={dollars} />
          <Pair label="Tokens in a turn" before={before.tokensTurn} after={after.tokensTurn} show={(value) => compact.format(value)} />
          <Pair label="Time of a turn" before={before.minutesTurn} after={after.minutesTurn} show={minutes} />
          {starts !== undefined && (
            <div className="mt-2 flex flex-col border-t border-border pt-3">
              <h3 className="text-xs font-medium text-muted-foreground/70 uppercase">Cost an hour, by what started its turns</h3>
              {starts.map(([label, was, is]) => <Pair key={label} label={label} before={was} after={is} show={dollars} scale={Math.max(...starts.flatMap(([, one, other]) => [one, other]))} />)}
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

function Comparison({ change }: { readonly change: Change }) {
  const first = change.agents[0]
  const cause = first?.starts?.[0]
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold text-balance">{change.title.charAt(0).toUpperCase() + change.title.slice(1)}</h1>
        <p className="text-[13px] text-muted-foreground">
          <span className="font-mono">{change.sha}</span> · <Age at={new Date(change.at).toISOString()} /> · {longFor(change.hours)} until the next change to the same files
        </p>
        <p className="text-[13px] text-muted-foreground">A turn counts as after once its agent had loaded the change.</p>
        {first !== undefined && (
          <p className="pt-2 text-[15px]">
            {first.name} cost {moreOrLess(first.after.cost - first.before.cost)}.
            {change.tasks !== null && ` A finished task cost ${dollars(Math.abs(change.tasks.after.cost - change.tasks.before.cost))} ${change.tasks.after.cost < change.tasks.before.cost ? 'less' : 'more'}.`}
            {cause !== undefined && ` ${dollars(cause[2] - cause[1])} of the rise came from turns started by ${cause[0].charAt(0).toLowerCase() + cause[0].slice(1)}.`}
          </p>
        )}
      </div>
      {change.tasks !== null && (
        <Card title="A finished task" note={<span className="text-muted-foreground">{change.tasks.before.count} before, {change.tasks.after.count} after</span>}>
          <Pair label="Cost" before={change.tasks.before.cost} after={change.tasks.after.cost} show={dollars} />
          <Pair label="Tokens" before={change.tasks.before.tokens} after={change.tasks.after.tokens} show={(value) => compact.format(value)} />
          <Pair label="Time from start to done" before={change.tasks.before.minutes} after={change.tasks.after.minutes} show={minutes} />
          <p className="pt-1 text-xs text-muted-foreground">The middle task of each side. {change.tasks.both} tasks that ran on both sides are left out.</p>
        </Card>
      )}
      {change.agents.map((agent, index) => <AgentCard key={agent.agent} agent={agent} isOpen={index === 0} />)}
      {change.agents.length === 0 && <p className="text-muted-foreground">No agent worked on both sides of this change yet.</p>}
      {change.more > 0 && <p className="text-[13px] text-muted-foreground">{change.more} more agents changed less than these.</p>}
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

const riseOf = ({ agents: [first] }: Change) => (first === undefined ? 0 : first.after.cost - first.before.cost)

const effectOf = (change: Change) => (change.hours < shortest ? 0 : Math.abs(riseOf(change)))

function Effect({ change }: { readonly change: Change }) {
  const [first] = change.agents
  if (first === undefined || change.hours < shortest) return <span className="text-[13px] text-muted-foreground">Too little time to compare, {longFor(change.hours)}</span>
  return <span className={cn('text-[13px] tabular-nums', riseColor(riseOf(change)))}>{first.name} cost {moreOrLess(riseOf(change))}, over {longFor(change.hours)}</span>
}

export function ChangesScreen() {
  const { change: chosen, order } = changesRoute.useSearch()
  const navigate = changesRoute.useNavigate()
  const change = changes.find((each) => each.sha === chosen)
  const rows = order === 'effect' ? changes.toSorted((one, other) => effectOf(other) - effectOf(one)) : changes
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <Link to="/usage" search={{}} className={tabLook(false)}>Usage</Link>
        <Link to="/usage/changes" search={{ order }} className={tabLook(true)}>Changes</Link>
      </Header>
      <div key={chosen} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
          {change !== undefined && (
            <>
              <Link to="/usage/changes" search={{ order }} className="self-start text-[13px] text-muted-foreground hover:text-foreground">← All changes</Link>
              <Comparison change={change} />
            </>
          )}
          {change === undefined && (
            <>
              <div className="flex items-center gap-3">
                <h1 className="mr-auto text-xs font-medium text-muted-foreground/70 uppercase">Changes to our agents</h1>
                <NativeSelect aria-label="Order" size="sm" value={order} onChange={(event) => void navigate({ search: { order: event.target.value as 'newest' | 'effect' }, replace: true })} className="text-[13px]">
                  <NativeSelectOption value="newest">Newest first</NativeSelectOption>
                  <NativeSelectOption value="effect">Largest effect first</NativeSelectOption>
                </NativeSelect>
              </div>
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {rows.map((each) => (
                  <li key={each.sha}>
                    <Link to="/usage/changes" search={{ order, change: each.sha }} data-change={each.sha} className="flex flex-col gap-0.5 px-4 py-3 hover:bg-accent/50">
                      <span className="flex gap-3">
                        <span className="min-w-0 flex-1 font-medium">{each.title.charAt(0).toUpperCase() + each.title.slice(1)}</span>
                        <span className="shrink-0 text-xs text-muted-foreground"><Age at={new Date(each.at).toISOString()} /></span>
                      </span>
                      <Effect change={each} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
