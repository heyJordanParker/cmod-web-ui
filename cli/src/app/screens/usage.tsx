import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import type { Account, Codex, Tokens } from '../../shared/schemas.js'
import { Header } from '../components/shell.js'
import { api, read } from '../lib/api.js'
import { cn } from '../lib/cn.js'
import { queries, queryClient } from '../lib/query.js'

type Period = 'today' | 'yesterday' | 'week' | 'month' | 'quarter'

type Breakdown = 'account' | 'model' | 'agent' | 'project' | 'time'

type Units = 'cost' | 'tokens'

const periods: readonly (readonly [Period, string])[] = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['week', '7 days'],
  ['month', '30 days'],
  ['quarter', '90 days'],
]

const breakdowns: readonly (readonly [Breakdown, string])[] = [
  ['account', 'Account'],
  ['model', 'Model'],
  ['agent', 'Agent type'],
  ['project', 'Project'],
  ['time', 'Time'],
]

const problems: Readonly<Record<string, string>> = {
  'proxy-down': 'CLIProxyAPI does not answer, so oneclaude reads no usage.',
  'plugin-off': "CLIProxyAPI runs without oneclaude's routing plugin.",
  unreadable: "oneclaude could not read the pool's status.",
}

const weekMs = 7 * 24 * 60 * 60 * 1000

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`

function paceText(ahead: number): string {
  const points = Math.round(Math.abs(ahead) * 100)
  return points === 0 ? 'on pace' : `${points}% ${ahead < 0 ? 'under' : 'over'} pace`
}

const paceColor = (ahead: number) => (ahead > 0.25 ? 'text-danger' : ahead > 0.05 ? 'text-warning' : ahead < -0.05 ? 'text-working' : 'text-muted')

function until(at: string | undefined, now: string): string {
  if (at === undefined) return 'unknown'
  const minutes = Math.round((Date.parse(at) - Date.parse(now)) / 60_000)
  if (minutes <= 0) return 'now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ${minutes % 60}m`
  if (hours < 48) return `1d ${hours % 24}h`
  return `${Math.round(minutes / 1440)}d`
}

const evenOf = (resetsAt: string | undefined, now: string) => (resetsAt === undefined ? undefined : Math.min(1, Math.max(0, 1 - (Date.parse(resetsAt) - Date.parse(now)) / weekMs)))

function Bar({ used, even, tone }: { readonly used: number; readonly even?: number | undefined; readonly tone: string }) {
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-line">
      <div className={cn('h-full rounded-full', tone)} style={{ width: `${Math.min(100, used * 100)}%` }} />
      {even !== undefined && <div className="absolute top-0 h-full w-0.5 bg-fg/70" style={{ left: `${even * 100}%` }} title={`Even pace: ${percent(even)}`} />}
    </div>
  )
}

const toneOf = (used: number, ahead: number | undefined) => (used >= 0.95 ? 'bg-danger' : ahead !== undefined && ahead > 0.25 ? 'bg-warning' : 'bg-accent')

const agentsLine = (agents: Readonly<Record<string, number>>) =>
  Object.entries(agents)
    .filter(([, count]) => count > 0)
    .map(([family, count]) => `${count} ${family}`)
    .join(', ')

type Blocks = Readonly<Record<string, readonly { readonly model?: string | undefined; readonly until: string; readonly reason: string }[]>>

const unexplained = ['quota', 'credential_quota', 'unauthorized', 'invalid_grant']

const lastBlock = (account: Account, blocks: Blocks, now: string) =>
  (account.auth_index === undefined ? [] : (blocks[account.auth_index] ?? []))
    .filter((block) => Date.parse(block.until) > Date.parse(now) && !unexplained.includes(block.reason))
    .map((block) => block.until)
    .sort()
    .at(-1)

function moment(at: string, now: string): string {
  const date = new Date(at)
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return date.toDateString() === new Date(now).toDateString() ? time : `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${time}`
}

const ago = (at: string, now: string) => {
  const passed = until(now, at)
  return passed === 'now' ? 'just now' : `${passed} ago`
}

const smallButton = 'rounded-md border border-line px-2.5 py-1 text-[13px] whitespace-nowrap hover:bg-hover disabled:opacity-40'

function usePanel() {
  return useMutation({ mutationFn: (page: 'dashboard' | 'sign-in') => read(api.usage.panel.$post({ json: { page } })) })
}

function PanelButton({ page, label }: { readonly page: 'dashboard' | 'sign-in'; readonly label: string }) {
  const panel = usePanel()
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={panel.isPending} onClick={() => panel.mutate(page)} className={smallButton}>
        {label}
      </button>
      {panel.isSuccess && <span className="text-xs text-faint">Opened in the browser on {panel.data.device}</span>}
      {panel.isError && <span className="text-xs text-danger">{panel.error.message}</span>}
    </span>
  )
}

function Trouble({ text, children }: { readonly text: string; readonly children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-warning">{text}</span>
      {children}
    </div>
  )
}

function RetryButton({ account }: { readonly account: Account }) {
  const retry = useMutation({ mutationFn: () => read(api.usage.retry.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={retry.isPending} onClick={() => retry.mutate()} className={smallButton}>
        Retry
      </button>
      {retry.isError && <span className="text-danger">{retry.error.message}</span>}
    </span>
  )
}

function ResetOffer({ account, now }: { readonly account: Account; readonly now: string }) {
  const [isAsking, setAsking] = useState(false)
  const reset = useMutation({ mutationFn: () => read(api.usage.reset.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  const offer = account.reset
  if (offer === undefined) return null
  if (!isAsking)
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>
          {offer.left} {offer.left === 1 ? 'reset' : 'resets'} until {moment(offer.expires, now)}
        </span>
        <button type="button" onClick={() => setAsking(true)} className={smallButton}>
          Reset
        </button>
      </div>
    )
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line p-3 text-[13px]">
      <span className="font-medium">
        Use {offer.label} on {account.name}?
      </span>
      <span className="text-muted">
        It refills {account.name}'s week now. {offer.left} {offer.left === 1 ? 'reset' : 'resets'} left.
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={reset.isPending}
          onClick={() => reset.mutate(undefined, { onSuccess: () => setAsking(false) })}
          className="rounded-md bg-accent px-2.5 py-1 text-[13px] text-white disabled:opacity-40"
        >
          Reset
        </button>
        <button type="button" onClick={() => setAsking(false)} className={smallButton}>
          Keep it
        </button>
      </div>
      {reset.isError && <span className="text-danger">{reset.error.message}</span>}
    </div>
  )
}

function AccountRow({ account, blocks, now }: { readonly account: Account; readonly blocks: Blocks; readonly now: string }) {
  const even = evenOf(account.resets_at, now)
  const ahead = even === undefined || account.empty ? undefined : account.used - even
  const blockedUntil = lastBlock(account, blocks, now)
  const agents = agentsLine(account.agents)
  const isBroken = account.refused !== undefined || account.signed_out
  return (
    <li className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex min-w-0 flex-col sm:w-44">
        <span className="truncate font-medium">{account.name}</span>
        {account.plan !== undefined && <span className="truncate text-xs text-faint">{account.plan.replace(/^default_claude_/, '').replaceAll('_', ' ')}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {account.refused !== undefined && (
          <Trouble text="refused">
            <RetryButton account={account} />
          </Trouble>
        )}
        {account.refused === undefined && account.signed_out && (
          <Trouble text="signed out">
            <PanelButton page="sign-in" label="Sign in" />
          </Trouble>
        )}
        {!isBroken && !account.known && <span className="text-xs text-faint">not read yet</span>}
        {!isBroken && account.known && (
          <>
            <Bar used={account.used} even={even} tone={toneOf(account.used, ahead)} />
            <div className="flex flex-wrap gap-x-3 text-xs text-muted">
              <span className={account.empty ? 'text-danger' : 'text-fg tabular-nums'}>{account.empty ? 'empty' : percent(account.used)}</span>
              {ahead !== undefined && <span className={paceColor(ahead)}>{paceText(ahead)}</span>}
              <span>refills in {until(account.resets_at, now)}</span>
              {account.throttled_at !== undefined && <span className="text-warning">throttled {ago(account.throttled_at, now)}</span>}
              <span>{agents === '' ? 'idle' : agents}</span>
              {account.projected && <span>refilled since its last reading</span>}
            </div>
          </>
        )}
        {!isBroken && account.signs_out_at !== undefined && (
          <Trouble text={`signs out at ${moment(account.signs_out_at, now)}`}>
            <PanelButton page="sign-in" label="Sign in" />
          </Trouble>
        )}
        {!isBroken && account.signs_out_at === undefined && blockedUntil !== undefined && (
          <Trouble text={`blocked until ${moment(blockedUntil, now)}`}>
            <RetryButton account={account} />
          </Trouble>
        )}
        {!isBroken && <ResetOffer account={account} now={now} />}
      </div>
    </li>
  )
}

const dayMs = 24 * 60 * 60 * 1000

const calendarDays = 8

function WeeklyResets({ accounts, now }: { readonly accounts: readonly Account[]; readonly now: string }) {
  const at = Date.parse(now)
  const midnight = new Date(at)
  midnight.setHours(0, 0, 0, 0)
  const start = midnight.getTime() - dayMs
  const span = calendarDays * dayMs
  const place = (time: number) => Math.min(100, Math.max(0, ((time - start) / span) * 100))
  const lanes = accounts
    .flatMap((account) => (account.known && account.resets_at !== undefined ? [{ account, resets: Date.parse(account.resets_at) }] : []))
    .sort((a, b) => a.resets - b.resets)
  if (lanes.length === 0) return null
  const nowAt = place(at)
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-medium text-faint uppercase">Weekly resets</h2>
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-[13px]">
        <div className="flex gap-3">
          <span className="w-28 shrink-0 sm:w-40" />
          <div className="flex flex-1 text-xs text-faint">
            {Array.from({ length: calendarDays }, (_, day) => {
              const date = new Date(start + day * dayMs + dayMs / 2)
              return (
                <span key={day} className="flex-1 truncate">
                  {date.toLocaleDateString([], { weekday: 'short' })} <span className="hidden sm:inline">{date.getDate()}</span>
                </span>
              )
            })}
          </div>
          <span className="w-24 shrink-0 sm:w-32" />
        </div>
        {lanes.map(({ account, resets }) => {
          const opened = resets - weekMs
          const pace = account.used / Math.max(at - opened, 60 * 60 * 1000)
          const runsOut = account.empty ? at : pace === 0 ? Number.POSITIVE_INFINITY : at + (1 - account.used) / pace
          const isNearlyEmpty = account.empty || account.used >= 0.95
          const left = place(opened)
          const right = place(resets)
          const out = Math.min(right, Math.max(nowAt, place(runsOut)))
          const resetIn = until(account.resets_at, now)
          return (
            <div key={account.name} className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate sm:w-40">{account.name}</span>
              <div className="relative h-3 flex-1">
                <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
                <div className="absolute top-0 h-full rounded-full bg-fg/25" style={{ left: `${left}%`, width: `${Math.max(0, nowAt - left)}%` }} />
                <div className={cn('absolute top-0 h-full rounded-full', isNearlyEmpty ? 'bg-danger' : 'bg-fg/45')} style={{ left: `${Math.max(left, nowAt)}%`, width: `${Math.max(0, out - Math.max(left, nowAt))}%` }} />
                <div className="absolute top-0 h-full rounded-full bg-fg/10" style={{ left: `${out}%`, width: `${Math.max(0, right - out)}%` }} />
                <div className="absolute -top-1 h-5 w-px bg-fg" style={{ left: `${nowAt}%` }} />
              </div>
              <span className={cn('w-24 shrink-0 text-right text-xs tabular-nums sm:w-32', isNearlyEmpty ? 'text-danger' : 'text-muted')}>
                {resetIn === 'now' ? 'now' : `in ${resetIn}`} · {account.empty ? 'empty' : `${percent(1 - account.used)} left`}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function CodexRow({ account, now }: { readonly account: Codex; readonly now: string }) {
  const even = evenOf(account.resets_at, now)
  const ahead = even === undefined || account.empty ? undefined : account.used - even
  return (
    <li className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <span className="truncate font-medium sm:w-44">{account.name}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {account.known && <Bar used={account.used} even={even} tone={toneOf(account.used, ahead)} />}
        <div className="flex flex-wrap gap-x-3 text-xs text-muted">
          {account.known && <span className="text-fg tabular-nums">{percent(account.used)}</span>}
          {ahead !== undefined && <span className={paceColor(ahead)}>{paceText(ahead)}</span>}
          {account.resets_at !== undefined && <span>refills in {until(account.resets_at, now)}</span>}
        </div>
      </div>
    </li>
  )
}

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 2 })

const kinds: readonly (readonly [keyof Tokens, string])[] = [
  ['input', 'Input'],
  ['output', 'Output'],
  ['cache_write', 'Cache writes'],
  ['cache_read', 'Cache reads'],
]

const sumOf = (counts: Tokens) => counts.input + counts.output + counts.cache_write + counts.cache_read

function DailyChart({ days, units }: { readonly days: readonly { readonly day: string; readonly rows: readonly { readonly tokens: Tokens; readonly cost: Tokens }[] }[]; readonly units: Units }) {
  const totals = days.map((day) => (day.rows.length === 0 ? undefined : day.rows.reduce((sum, row) => sum + sumOf(units === 'cost' ? row.cost : row.tokens), 0)))
  const peak = Math.max(0, ...totals.map((total) => total ?? 0))
  const label = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })
  const amount = (value: number) => (units === 'cost' ? dollars.format(value) : compact.format(value))
  if (days.length === 0) return null
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-panel px-4 py-3">
      <div className="flex items-baseline justify-between text-xs text-faint">
        <span>Usage per day, last 30 days</span>
        <span className="tabular-nums">peak {amount(peak)}</span>
      </div>
      <div className="flex h-24 items-end gap-[3px]">
        {days.map((day, index) => {
          const total = totals[index]
          return (
            <div
              key={day.day}
              title={`${label(day.day)}: ${total === undefined ? 'no requests' : amount(total)}`}
              className={cn('flex-1 rounded-sm', total === undefined ? 'h-px bg-line' : 'bg-claude')}
              style={total === undefined ? undefined : { height: `${peak === 0 ? 0 : Math.max(2, (total / peak) * 100)}%` }}
            />
          )
        })}
      </div>
      <div className="flex justify-between text-xs text-faint">
        <span>{label(days[0]?.day ?? '')}</span>
        <span>{label(days.at(-1)?.day ?? '')}</span>
      </div>
    </div>
  )
}

function Optimize() {
  const [isAsking, setAsking] = useState(false)
  const sessions = useQuery(queries.sessions())
  const running = (sessions.data ?? []).filter((session) => session.isRunning)
  const [chosen, setChosen] = useState('')
  const target = chosen === '' ? running[0]?.id : chosen
  const optimize = useMutation({ mutationFn: (session: string) => read(api.usage.optimize.$post({ json: { session } })) })
  if (!isAsking)
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setAsking(true)} className={smallButton}>
          Optimize usage
        </button>
        {optimize.isSuccess && <span className="text-xs text-faint">Sent. The session works on it now.</span>}
      </div>
    )
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-panel p-3 text-[13px]">
      <span className="font-medium">Ask an agent to optimize your usage?</span>
      <span className="text-muted">It gets your last 30 days of usage, by agent, project and model, as a prompt.</span>
      <select value={target ?? ''} onChange={(event) => setChosen(event.target.value)} className="rounded-md border border-line bg-panel px-2 py-1">
        {running.map((session) => (
          <option key={session.id} value={session.id}>
            {session.title || session.id.slice(0, 8)}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={target === undefined || optimize.isPending}
          onClick={() => target !== undefined && optimize.mutate(target, { onSuccess: () => setAsking(false) })}
          className="rounded-md bg-accent px-2.5 py-1 text-[13px] text-white disabled:opacity-40"
        >
          Ask the agent
        </button>
        <button type="button" onClick={() => setAsking(false)} className={smallButton}>
          Cancel
        </button>
      </div>
      {optimize.isError && <span className="text-danger">{optimize.error.message}</span>}
    </div>
  )
}

function UsageTable() {
  const [period, setPeriod] = useState<Period>('today')
  const [by, setBy] = useState<Breakdown>('account')
  const [units, setUnits] = useState<Units>('cost')
  const table = useQuery(queries.usageTable({ period, by, units }))
  const shown = (counts: Tokens, kind: keyof Tokens) => (units === 'cost' ? dollars.format(counts[kind]) : compact.format(counts[kind]))
  const total = (counts: Tokens) => (units === 'cost' ? dollars.format(sumOf(counts)) : compact.format(sumOf(counts)))
  const pick = (row: { readonly tokens: Tokens; readonly cost: Tokens }) => (units === 'cost' ? row.cost : row.tokens)
  const data = table.data
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-xs font-medium text-faint uppercase">Usage</h2>
        <div className="flex rounded-md border border-line p-0.5">
          {periods.map(([key, label]) => (
            <button key={key} type="button" onClick={() => setPeriod(key)} className={cn('rounded px-2 py-0.5 text-[13px]', period === key ? 'bg-hover text-fg' : 'text-muted hover:text-fg')}>
              {label}
            </button>
          ))}
        </div>
        <select value={by} onChange={(event) => setBy(event.target.value as Breakdown)} className="rounded-md border border-line bg-panel px-2 py-1 text-[13px]">
          {breakdowns.map(([key, label]) => (
            <option key={key} value={key}>
              By {label.toLowerCase()}
            </option>
          ))}
        </select>
        <div className="flex rounded-md border border-line p-0.5">
          {(['cost', 'tokens'] as const).map((key) => (
            <button key={key} type="button" onClick={() => setUnits(key)} className={cn('rounded px-2 py-0.5 text-[13px]', units === key ? 'bg-hover text-fg' : 'text-muted hover:text-fg')}>
              {key === 'cost' ? 'API prices' : 'Tokens'}
            </button>
          ))}
        </div>
      </div>
      {table.isError && <p className="text-danger">{table.error.message}</p>}
      {data === null && <p className="text-muted">oneclaude recorded no usage for this period yet.</p>}
      {data !== null && data !== undefined && (
        <div className="overflow-x-auto rounded-xl border border-line bg-panel">
          <table className="w-full text-[13px] tabular-nums">
            <thead>
              <tr className="border-b border-line text-left text-xs text-faint">
                <th className="px-4 py-2 font-medium">{breakdowns.find(([key]) => key === by)?.[1]}</th>
                {kinds.map(([key, label]) => (
                  <th key={key} className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                    {label}
                  </th>
                ))}
                <th className="px-4 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.key || row.label} className="border-b border-line last:border-0">
                  <td className="max-w-56 truncate px-4 py-2">{row.label || 'Not recorded'}</td>
                  {kinds.map(([key]) => (
                    <td key={key} className="hidden px-3 py-2 text-right text-muted sm:table-cell">
                      {shown(pick(row), key)}
                    </td>
                  ))}
                  <td className="px-4 py-2 text-right">{total(pick(row))}</td>
                </tr>
              ))}
              <tr className="font-medium">
                <td className="px-4 py-2">{data.total.label}</td>
                {kinds.map(([key]) => (
                  <td key={key} className="hidden px-3 py-2 text-right sm:table-cell">
                    {shown(pick(data.total), key)}
                  </td>
                ))}
                <td className="px-4 py-2 text-right">{total(pick(data.total))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {data !== null && data !== undefined && <DailyChart days={data.days} units={units} />}
      {data !== null && data !== undefined && (by === 'agent' || by === 'project') && data.rows.some((row) => row.key === '') && (
        <p className="text-xs text-faint">Not recorded: requests from before oneclaude recorded agent types and projects, and from conversations whose record never reached the pool.</p>
      )}
      <Optimize />
    </section>
  )
}

export function UsageScreen() {
  const usage = useQuery(queries.usage())
  const status = usage.data?.reading?.status
  const pool = status?.pool
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-semibold">Usage</h1>
        {pool !== undefined && <span className="hidden whitespace-nowrap text-faint sm:inline">{pool.accounts} accounts</span>}
        <div className="ml-auto flex items-center gap-2">
          <PanelButton page="dashboard" label="Open dashboard" />
          <PanelButton page="sign-in" label="Add account" />
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6">
          {usage.isPending && <p className="text-muted">Reading the pool…</p>}
          {usage.isError && <p className="text-danger">{usage.error.message}</p>}
          {usage.data?.problem !== null && usage.data?.problem !== undefined && <p className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-danger">{problems[usage.data.problem]}</p>}
          {status !== undefined && pool !== undefined && (
            <>
              <section className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-5">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="text-3xl font-semibold tabular-nums">{percent(pool.used)}</span>
                  <span className="text-muted">of the pool's week used</span>
                  {pool.pace !== undefined && <span className={cn('font-medium', paceColor(pool.pace))}>{paceText(pool.pace)}</span>}
                </div>
                <Bar used={pool.used} even={pool.even} tone={toneOf(pool.used, pool.pace)} />
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                  {pool.next_refill !== undefined && (
                    <span>
                      next refill in {until(pool.next_refill, status.now)} frees {percent(pool.refill_gain)}
                    </span>
                  )}
                  <span>{pool.agents} agents running</span>
                  {pool.known < pool.accounts && <span>{pool.accounts - pool.known} accounts not read yet</span>}
                </div>
                {pool.limit_reached && <p className="text-[13px] text-danger">The pool reached its agent limit. New agents wait for one to finish.</p>}
              </section>
              <section className="flex flex-col gap-2">
                <h2 className="text-xs font-medium text-faint uppercase">Claude accounts</h2>
                <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
                  {status.accounts.map((account) => (
                    <AccountRow key={account.name} account={account} blocks={usage.data?.reading?.blocks ?? {}} now={status.now} />
                  ))}
                </ul>
              </section>
              {status.codex.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-faint uppercase">Codex accounts</h2>
                  <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
                    {status.codex.map((account) => (
                      <CodexRow key={account.name} account={account} now={status.now} />
                    ))}
                  </ul>
                </section>
              )}
              <WeeklyResets accounts={status.accounts} now={status.now} />
              <UsageTable />
              {status.log.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-faint uppercase">Log</h2>
                  <ul className="divide-y divide-line rounded-xl border border-line bg-panel text-[13px]">
                    {status.log
                      .toReversed()
                      .slice(0, 50)
                      .map((entry, index) => (
                        <li key={`${entry.at}-${index}`} className="flex gap-3 px-4 py-2">
                          <span className="shrink-0 text-faint tabular-nums">{new Date(entry.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                          <span className={entry.level === 'WARN' ? 'text-warning' : 'text-muted'}>{entry.text}</span>
                        </li>
                      ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
