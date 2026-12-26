import { useMutation, useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { plainOf } from '../lib/text.js'
import type { Tokens, UsageRow } from '../../shared/schemas.js'
import { api, read } from '../lib/api.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { usageRoute, type UsageSearch } from '../router.js'
import { Loading } from './loading.js'
import { NativeSelect, NativeSelectOption } from './ui/native-select.js'
import { Choice, dayMs, percent, shownRows, smallButton } from './usage-parts.js'

const periods: readonly (readonly [UsageSearch['period'], string])[] = [
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['week', '7 days'],
  ['month', '30 days'],
  ['quarter', '90 days'],
]

/** oneclaude gives time in hours for one day, and in weeks for 90. */
const breakdownsIn = (period: UsageSearch['period']) => [
  ['project', 'Project'],
  ['worktree', 'Worktree'],
  ['model', 'Model'],
  ['agent', 'Agent type'],
  ['account', 'Account'],
  ['time', period === 'today' || period === 'yesterday' ? 'Hour' : period === 'quarter' ? 'Week' : 'Day'],
] as const

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })

const kinds: readonly (readonly [keyof Tokens, string])[] = [
  ['input', 'Input'],
  ['output', 'Output'],
  ['cache_write', 'Cache writes'],
  ['cache_read', 'Cache reads'],
]

const sumOf = (counts: Tokens) => counts.input + counts.output + counts.cache_write + counts.cache_read

const seriesColors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

const otherColor = 'color-mix(in srgb, var(--foreground) 22%, transparent)'

const money = (value: number) => (value < 0.005 ? '$0' : value < 10 ? `$${value.toFixed(2)}` : `$${Math.round(value).toLocaleString('en')}`)

const cachedOf = ({ input, cache_write, cache_read }: Tokens) => (input + cache_write + cache_read === 0 ? undefined : cache_read / (input + cache_write + cache_read))

const dayName = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })

type Days = readonly { readonly day: string; readonly rows: readonly UsageRow[] }[]

const inPeriod = (day: string, today: string, period: UsageSearch['period']) => {
  const ago = Math.round((Date.parse(today) - Date.parse(day)) / dayMs)
  return period === 'today' ? ago === 0 : period === 'yesterday' ? ago === 1 : period === 'week' ? ago < 7 : true
}

/** A step of 1, 2, or 5 that puts two to four lines under the peak. */
const stepOf = (peak: number) => {
  const size = 10 ** Math.floor(Math.log10(peak / 2))
  return [1, 2, 5, 10].map((each) => each * size).filter((step) => peak / step >= 2).at(-1) ?? size
}

function DayChart({ days, today, period, value, amount, series, pointed }: { readonly days: Days; readonly today: string; readonly period: UsageSearch['period']; readonly value: (row: UsageRow) => number; readonly amount: (value: number) => string; readonly series: readonly UsageRow[]; readonly pointed: string | undefined }) {
  const [over, setOver] = useState<number>()
  const stacks = days.map(({ rows }) => {
    const parts = series.map(({ key }) => rows.filter((row) => row.key === key).reduce((sum, row) => sum + value(row), 0))
    const total = rows.reduce((sum, row) => sum + value(row), 0)
    return { parts: [...parts, total - parts.reduce((a, b) => a + b, 0)], total }
  })
  const peak = Math.max(...stacks.map(({ total }) => total), 0)
  if (peak === 0) return <p className="py-10 text-center text-muted-foreground">No requests in the last 30 days.</p>
  const step = stepOf(peak)
  const top = Math.ceil(peak / step) * step
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, line) => line * step)
  const shown = over === undefined ? undefined : stacks[over]
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative h-56">
        {lines.map((line) => (
          <div key={line} className="pointer-events-none absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${(line / top) * 100}%`, height: 0 }}>
            <span className="w-11 shrink-0 text-right text-2xs text-muted-foreground tabular-nums">{line === 0 ? '0' : amount(line)}</span>
            <span className={cn('h-px flex-1', line === 0 ? 'bg-input' : 'bg-border')} />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-13 flex" onPointerLeave={() => setOver(undefined)}>
          {stacks.map(({ parts, total }, index) => (
            <div key={days[index]!.day} onPointerEnter={() => setOver(index)} className={cn('flex h-full flex-1 items-end justify-center px-[1.5px]', over === index && 'bg-accent')}>
              <div className={cn('flex w-full max-w-7 flex-col-reverse gap-[2px] overflow-hidden rounded-t-sm transition-opacity', !inPeriod(days[index]!.day, today, period) && 'opacity-35')} style={{ height: `${(total / top) * 100}%` }}>
                {parts.map((part, at) =>
                  part <= 0 ? null : (
                    <div key={at} className="min-h-px transition-opacity" style={{ flex: `${part} 1 0`, background: at < series.length ? seriesColors[at] : otherColor, opacity: pointed === undefined || series[at]?.key === pointed ? 1 : 0.2 }} />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
        {shown !== undefined && over !== undefined && (
          <div className={cn('pointer-events-none absolute top-0 z-10 flex min-w-48 flex-col gap-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg')} style={over < days.length / 2 ? { left: `calc(3.25rem + (100% - 3.25rem) * ${(over + 1) / days.length} + 6px)` } : { right: `calc((100% - 3.25rem) * ${1 - over / days.length} + 6px)` }}>
            <span className="flex justify-between gap-6 font-medium">
              {dayName(days[over]!.day)} <span className="tabular-nums">{amount(shown.total)}</span>
            </span>
            {shown.parts.map((part, at) =>
              part <= 0 ? null : (
                <span key={at} className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 shrink-0 rounded-[2px]" style={{ background: at < series.length ? seriesColors[at] : otherColor }} />
                  <span className="min-w-0 flex-1 truncate">{at < series.length ? series[at]!.label || 'Not recorded' : 'Other'}</span>
                  <span className="text-foreground tabular-nums">{amount(part)}</span>
                </span>
              ),
            )}
          </div>
        )}
      </div>
      <div className="flex justify-between pl-13 text-2xs text-muted-foreground">
        {[0, Math.floor(days.length / 3), Math.floor((days.length * 2) / 3), days.length - 1].map((at) => (
          <span key={at}>{dayName(days[at]!.day)}</span>
        ))}
      </div>
    </div>
  )
}

const head = 'px-3 py-2 text-right font-medium'

export function Spent() {
  const { period, by, units, project } = usageRoute.useSearch()
  const navigate = usageRoute.useNavigate()
  const choose = (choice: Partial<UsageSearch>) => void navigate({ search: (before) => ({ ...before, ...choice }), replace: true })
  const table = useQuery({ ...queries.usageTable({ period, by, units, project }), placeholderData: (before) => before })
  const [pointed, setPointed] = useState<string>()
  const [isWhole, setWhole] = useState(false)
  const data = table.data
  const value = (row: UsageRow) => sumOf(units === 'cost' ? row.cost : row.tokens)
  const amount = (each: number) => (units === 'cost' ? money(each) : compact.format(each))
  const sums = new Map<string, { readonly row: UsageRow; total: number }>()
  for (const { rows } of data?.days ?? [])
    for (const row of rows) {
      const sum = sums.get(row.key) ?? { row, total: 0 }
      sum.total += value(row)
      sums.set(row.key, sum)
    }
  const series = by === 'time' ? [] : [...sums.values()].filter(({ row }) => row.key !== '').sort((a, b) => b.total - a.total).slice(0, 5).map(({ row }) => row)
  const colorOf = (key: string) => {
    const at = series.findIndex((each) => each.key === key)
    return at === -1 ? otherColor : seriesColors[at]
  }
  const grand = data == null ? 0 : value(data.total)
  const most = Math.max(...(data?.rows ?? []).map(value), 0)
  const cached = data == null ? undefined : cachedOf(data.total.tokens)
  const rows = isWhole ? (data?.rows ?? []) : (data?.rows ?? []).slice(0, shownRows)
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Choice label="Period" choices={periods} value={period} onChoose={(period) => choose({ period })} />
        <span className="flex-1" />
        <Choice label="Unit" choices={[['cost', 'API prices'], ['tokens', 'Tokens']]} value={units} onChoose={(units) => choose({ units })} />
      </div>
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-3 px-5 pt-5">
          <div className="flex flex-col">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{data == null ? '–' : amount(grand)}</span>
            <span className="text-[13px] text-muted-foreground">
              {periods.find(([key]) => key === period)?.[1]}
              {project !== undefined && <> in {project}</>}
            </span>
          </div>
          {data != null && kinds.map(([kind, label]) => (
            <div key={kind} className="flex flex-col">
              <span className="text-[13px] font-medium tabular-nums">{amount((units === 'cost' ? data.total.cost : data.total.tokens)[kind])}</span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
          {cached !== undefined && (
            <div className="flex flex-col" title="Cache reads out of all input">
              <span className={cn('text-[13px] font-medium tabular-nums', cached < 0.9 && 'text-warning')}>{percent(cached)}</span>
              <span className="text-xs text-muted-foreground">Input from cache</span>
            </div>
          )}
        </div>
        <div className="px-3 pt-6 pb-4 sm:px-5">{data == null ? table.isPending ? <Loading rows={6} /> : <p className="text-muted-foreground">oneclaude recorded no usage for this period yet.</p> : <DayChart days={data.days} today={data.today} period={period} value={value} amount={amount} series={series} pointed={pointed} />}</div>
        {table.isError && <p className="px-5 pb-4 text-destructive">{table.error.message}</p>}
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2.5">
          {project === undefined ? (
            <Choice label="Split by" choices={breakdownsIn(period)} value={by} onChoose={(by) => (setWhole(false), choose({ by }))} />
          ) : (
            <span className="flex items-center gap-1 text-[13px]">
              <button type="button" onClick={() => choose({ project: undefined, by: 'project' })} className="rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                All projects
              </button>
              <ChevronRight className="size-3.5 text-muted-foreground" />
              <span className="px-1 font-medium">{project}</span>
              <span className="w-2" />
              <Choice label="Split by" choices={breakdownsIn(period).filter(([key]) => key !== 'project')} value={by === 'project' ? 'worktree' : by} onChoose={(by) => choose({ by })} />
            </span>
          )}
        </div>
        {data != null && (
          <div className="overflow-x-auto" onPointerLeave={() => setPointed(undefined)}>
            <table className="w-full text-[13px] tabular-nums">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="py-2 pr-3 pl-5 text-left font-medium">{breakdownsIn(period).find(([key]) => key === by)?.[1]}</th>
                  <th className={head}>Total</th>
                  <th className="hidden w-44 px-3 py-2 text-left font-medium xl:table-cell">Share</th>
                  {kinds.map(([key, label]) => (
                    <th key={key} className={cn(head, 'hidden sm:table-cell')}>
                      {label}
                    </th>
                  ))}
                  <th className={cn(head, 'hidden pr-5 sm:table-cell')} title="Cache reads out of all input">
                    Cached
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const each = cachedOf(row.tokens)
                  const opens = by === 'project' && project === undefined && row.key !== ''
                  return (
                    <tr key={row.key || row.label} onPointerEnter={() => setPointed(series.some(({ key }) => key === row.key) ? row.key : undefined)} onClick={() => opens && (setWhole(false), choose({ project: row.key, by: 'worktree' }))} className={cn('group border-t border-border/60 hover:bg-accent', opens && 'cursor-pointer')}>
                      <td className="max-w-64 py-2 pr-3 pl-5">
                        <span className="flex min-w-0 items-center gap-2.5">
                          {by !== 'time' && <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: colorOf(row.key) }} />}
                          {opens ? <button type="button" className="truncate text-left">{row.label}</button> : <span className={cn('truncate', row.key === '' && 'text-muted-foreground')}>{row.label || 'Not recorded'}</span>}
                          {opens && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100" />}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-medium">{amount(value(row))}</td>
                      <td className="hidden px-3 py-2 xl:table-cell">
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                            <span className="block h-full rounded-full" style={{ width: `${most === 0 ? 0 : (value(row) / most) * 100}%`, background: by === 'time' ? 'var(--chart-1)' : colorOf(row.key) }} />
                          </span>
                          <span className="w-9 text-right text-xs text-muted-foreground">{percent(grand === 0 ? 0 : value(row) / grand)}</span>
                        </span>
                      </td>
                      {kinds.map(([key]) => (
                        <td key={key} className="hidden px-3 py-2 text-right text-muted-foreground sm:table-cell">
                          {amount((units === 'cost' ? row.cost : row.tokens)[key])}
                        </td>
                      ))}
                      <td className={cn('hidden py-2 pr-5 pl-3 text-right sm:table-cell', each !== undefined && each < 0.9 ? 'text-warning' : 'text-muted-foreground')}>{each === undefined ? '' : percent(each)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {(by === 'agent' || by === 'project' || by === 'worktree') && data.rows.some((row) => row.key === '') && <p className="border-t border-border/60 px-5 py-2.5 text-xs text-muted-foreground">Not recorded: requests that named no session, and those from before oneclaude recorded agent types, projects, and worktrees.</p>}
            {data.rows.length > shownRows && (
              <button type="button" onClick={() => setWhole(!isWhole)} className="w-full border-t border-border/60 py-2.5 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground">
                {isWhole ? 'Show fewer' : `Show all ${data.rows.length}`}
              </button>
            )}
          </div>
        )}
      </div>
      <Optimize />
    </section>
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
        {optimize.isSuccess && <span className="text-xs text-muted-foreground/70">Sent. The session works on it now.</span>}
      </div>
    )
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 text-[13px]">
      <span className="font-medium">Ask an agent to optimize your usage?</span>
      <span className="text-muted-foreground">It gets your last 30 days of usage, by agent, project and model, as a prompt.</span>
      <NativeSelect aria-label="Session" size="sm" value={target ?? ''} onChange={(event) => setChosen(event.target.value)} className="w-full">
        {running.map((session) => (
          <NativeSelectOption key={session.id} value={session.id}>
            {plainOf(session.title, []) || session.id.slice(0, 8)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={target === undefined || optimize.isPending}
          onClick={() => target !== undefined && optimize.mutate(target, { onSuccess: () => setAsking(false) })}
          className="rounded-md bg-primary px-2.5 py-1 text-[13px] text-white disabled:opacity-40"
        >
          Ask the agent
        </button>
        <button type="button" onClick={() => setAsking(false)} className={smallButton}>
          Cancel
        </button>
      </div>
      {optimize.isError && <span className="text-destructive">{optimize.error.message}</span>}
    </div>
  )
}
