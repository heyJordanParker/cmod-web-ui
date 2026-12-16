import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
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

function AccountRow({ account, now }: { readonly account: Account; readonly now: string }) {
  const even = evenOf(account.resets_at, now)
  const ahead = even === undefined || account.empty ? undefined : account.used - even
  const retry = useMutation({ mutationFn: () => read(api.usage.retry.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  const reset = useMutation({ mutationFn: () => read(api.usage.reset.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  return (
    <li className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-col sm:w-44">
        <span className="truncate font-medium">{account.name}</span>
        {account.plan !== undefined && <span className="truncate text-xs text-faint">{account.plan.replace(/^default_claude_/, '').replaceAll('_', ' ')}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {account.known ? <Bar used={account.used} even={even} tone={toneOf(account.used, ahead)} /> : <span className="text-xs text-faint">Usage not read yet</span>}
        <div className="flex flex-wrap gap-x-3 text-xs text-muted">
          {account.known && <span className="text-fg tabular-nums">{percent(account.used)}</span>}
          {ahead !== undefined && <span className={paceColor(ahead)}>{paceText(ahead)}</span>}
          {account.resets_at !== undefined && <span>refills in {until(account.resets_at, now)}</span>}
          {agentsLine(account.agents) !== '' && <span>{agentsLine(account.agents)}</span>}
        </div>
        {account.signed_out && <span className="text-xs text-danger">Signed out. Sign in again from /accounts in Claude Code.</span>}
        {account.refused !== undefined && <span className="text-xs text-danger">{account.refused}</span>}
        {account.throttled_at !== undefined && <span className="text-xs text-warning">Throttled since {new Date(account.throttled_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
        {(retry.isError || reset.isError) && <span className="text-xs text-danger">{(retry.error ?? reset.error)?.message}</span>}
      </div>
      <div className="flex gap-2">
        {(account.refused !== undefined || account.throttled_at !== undefined) && (
          <button type="button" disabled={retry.isPending} onClick={() => retry.mutate()} className="rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover disabled:opacity-40">
            Retry
          </button>
        )}
        {account.reset !== undefined && account.reset.left > 0 && (
          <button type="button" disabled={reset.isPending} onClick={() => reset.mutate()} title={`${account.reset.left} left, until ${new Date(account.reset.expires).toLocaleDateString()}`} className="rounded-md border border-line px-2.5 py-1 text-[13px] hover:bg-hover disabled:opacity-40">
            {account.reset.label}
          </button>
        )}
      </div>
    </li>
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
        {pool !== undefined && <span className="text-faint">{pool.accounts} accounts</span>}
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
                    <AccountRow key={account.name} account={account} now={status.now} />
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
