import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { until } from '../../shared/pool-bar.js'
import { Loading } from '../components/loading.js'
import { PoolBar, PoolPace } from '../components/pool-bar.js'
import { Header } from '../components/shell.js'
import { Accounts, useRequests } from '../components/usage-accounts.js'
import { moment, PanelButton, percent, Section, shownRows, smallButton } from '../components/usage-parts.js'
import { Requests } from '../components/usage-requests.js'
import { Spent } from '../components/usage-spent.js'
import { queries } from '../lib/query.js'

const problems: Readonly<Record<string, string>> = {
  'proxy-down': 'CLIProxyAPI does not answer, so oneclaude reads no usage.',
  'plugin-off': "CLIProxyAPI runs without oneclaude's routing plugin.",
  unreadable: "oneclaude could not read the pool's status.",
}

type Entry = { readonly at: string; readonly level: string; readonly text: string }

/** The last 7 days of the pool's log, or its last day until those are there. */
function Log({ lastDay, now }: { readonly lastDay: readonly Entry[]; readonly now: string }) {
  const entries: readonly Entry[] = useRequests()?.log ?? lastDay
  const [isWhole, setWhole] = useState(false)
  if (entries.length === 0) return null
  return (
    <Section
      title="Log"
      action={
        entries.length > shownRows && (
          <button type="button" onClick={() => setWhole(!isWhole)} className={smallButton}>
            {isWhole ? 'Show fewer' : `Show all ${entries.length}`}
          </button>
        )
      }
    >
      <ul className="rounded-xl border border-border bg-card py-2 text-[13px]">
        {entries
          .toReversed()
          .slice(0, isWhole ? undefined : shownRows)
          .map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="flex gap-4 px-5 py-1">
              <span className="w-20 shrink-0 text-muted-foreground tabular-nums">{moment(entry.at, now)}</span>
              <span className={entry.level === 'WARN' ? 'text-warning' : 'text-muted-foreground'}>{entry.text}</span>
            </li>
          ))}
      </ul>
    </Section>
  )
}

export function UsageScreen() {
  const usage = useQuery(queries.usage())
  const reading = usage.data?.reading
  const status = reading?.status
  const pool = status?.pool
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-semibold">Usage</h1>
        <div className="ml-auto">
          <PanelButton page="dashboard" label="Open dashboard" />
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-6">
          {usage.isPending && <Loading rows={6} />}
          {usage.isError && <p className="text-destructive">{usage.error.message}</p>}
          {usage.data?.problem != null && <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive">{problems[usage.data.problem]}</p>}
          {status !== undefined && pool !== undefined && (
            <>
              <section className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
                  <span className="text-sm font-semibold tabular-nums">{percent(pool.used)} of the week used</span>
                  <span>
                    <PoolPace pool={pool} />
                  </span>
                  <span className="text-muted-foreground sm:ml-auto">
                    {pool.next_refill !== undefined && (
                      <>
                        Next refill in {until(pool.next_refill, status.now)} frees {percent(pool.refill_gain)},{' '}
                      </>
                    )}
                    {pool.agents} agents running
                  </span>
                </div>
                <PoolBar used={pool.used} even={pool.even} className="h-2.5" />
                {pool.known < pool.accounts && <p className="text-[13px] text-muted-foreground">{pool.accounts - pool.known} accounts not read yet</p>}
                {pool.limit_reached && <p className="text-[13px] text-destructive">The pool reached its agent limit. New agents wait for one to finish.</p>}
              </section>
              <Spent />
              <Accounts accounts={status.accounts} codex={status.codex} blocks={reading?.blocks ?? {}} now={status.now} />
              <Requests />
              <Log lastDay={status.log} now={status.now} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
