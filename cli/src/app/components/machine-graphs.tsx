import { useState, type PointerEvent } from 'react'
import { useHistory } from '../data/machines.js'
import { Loading } from './loading.js'
import { lineOf, ranges, type Range, type Reading } from '../../shared/telemetry.js'
import type { Readings } from '../../shared/schemas.js'

const gigabyte = 1024 ** 3

const size = { width: 300, height: 48 }

const moment = (at: number, range: Range) => new Date(at).toLocaleString(undefined, range === '1h' || range === '24h' ? { hour: '2-digit', minute: '2-digit' } : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/** One reading over time. Pressing or pointing at it names the value at that time. */
function Graph({ title, points, top, range, format }: { readonly title: string; readonly points: readonly Reading[]; readonly top: number; readonly range: Range; readonly format: (value: number) => string }) {
  const [at, setAt] = useState<number>()
  const to = points.at(-1)?.at ?? 0
  const from = to - ranges[range]
  const shown = points.filter((point) => point.at >= from)
  const picked = shown.find((point) => point.at === at) ?? shown.at(-1)
  // A collector that missed more than two of the asked span's hundredths was off.
  const path = lineOf(shown, { from, to, top, gap: ranges[range] / 50, ...size })
  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const asked = from + ((event.clientX - box.left) / box.width) * (to - from)
    setAt(shown.reduce((near, each) => (Math.abs(each.at - asked) < Math.abs(near - asked) ? each.at : near), to))
  }
  return (
    <figure className="flex min-w-0 flex-col gap-1">
      <figcaption className="flex items-baseline gap-2 text-xs">
        <span className="text-muted-foreground">{title}</span>
        <span className="ml-auto truncate font-medium tabular-nums">{picked === undefined ? 'No readings' : format(picked.value)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none" role="img" aria-label={`${title} over ${range}`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(undefined)} className="h-12 w-full touch-pan-y overflow-visible border-b border-border text-primary">
        <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {at !== undefined && picked !== undefined && <line x1={((picked.at - from) / (to - from)) * size.width} x2={((picked.at - from) / (to - from)) * size.width} y1={0} y2={size.height} stroke="var(--muted-foreground)" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
      </svg>
      <span className="h-4 text-[11px] text-muted-foreground/70 tabular-nums">{at !== undefined && picked !== undefined ? moment(picked.at, range) : ''}</span>
    </figure>
  )
}

export function MachineGraphs({ readings, range }: { readonly readings: Readings; readonly range: Range }) {
  const history = useHistory(readings.id, range)
  const points = history.data ?? []
  // A reading holds the free space of the fullest disk, so the graph reaches that disk's size.
  const fullest = readings.disks.toSorted((one, other) => one.freeBytes - other.freeBytes)[0]
  if (history.isError) return <p className="text-xs text-destructive">{history.error.message}</p>
  if (history.isPending) return <Loading rows={2} />
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Graph title="CPU" range={range} top={100} points={points.map((point) => ({ at: point.at, value: point.cpuPct }))} format={(value) => `${Math.round(value)}%`} />
      <Graph title="Memory used" range={range} top={readings.memTotalBytes} points={points.map((point) => ({ at: point.at, value: readings.memTotalBytes - point.memAvailBytes }))} format={(value) => `${(value / gigabyte).toFixed(1)} of ${Math.round(readings.memTotalBytes / gigabyte)} GB`} />
      <Graph title="Disk free" range={range} top={fullest?.totalBytes ?? 0} points={points.map((point) => ({ at: point.at, value: point.diskFreeBytes }))} format={(value) => `${Math.round(value / gigabyte)} GB`} />
    </div>
  )
}
