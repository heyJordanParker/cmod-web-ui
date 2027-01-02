import type { Machine, Readings, Subagent } from './schemas.js'

export const ranges = { '1h': 3_600_000, '24h': 86_400_000, '7d': 604_800_000, '30d': 2_592_000_000 } as const

export type Range = keyof typeof ranges

export type Measured = { readonly name: string; readonly machine?: Machine; readonly readings?: Readings; readonly subagents: readonly Subagent[] }

const hostName = (name: string) => name.toLowerCase().replace(/\.local$/, '')

const same = (one: string, other: string) => hostName(one) === hostName(other)

/** Each machine anyhost joined with what Infinity measured of it, which names a machine by its host name. A measured machine anyhost never joined follows. */
export function withTelemetry(machines: readonly Machine[], readings: readonly Readings[], subagents: readonly Subagent[]): Measured[] {
  const under = (name: string, id: string | undefined) => subagents.filter((each) => same(each.machine, name) || (id !== undefined && same(each.machine, id)))
  const joined = machines.map((machine) => {
    const found = readings.find((each) => same(each.id, machine.name))
    return { name: machine.name, machine, ...(found === undefined ? {} : { readings: found }), subagents: under(machine.name, found?.id) }
  })
  const others = readings.filter((each) => !machines.some((machine) => same(each.id, machine.name)))
  return [...joined, ...others.map((each) => ({ name: each.id, readings: each, subagents: under(each.id, each.id) }))]
}

export type Reading = { readonly at: number; readonly value: number }

type Frame = { readonly from: number; readonly to: number; readonly top: number; readonly width: number; readonly height: number; readonly gap: number }

/** The SVG path of a graph, which starts a new line after more than `gap` without a reading. */
export function lineOf(points: readonly Reading[], { from, to, top, width, height, gap }: Frame): string {
  const round = (value: number) => Math.round(value * 10) / 10
  const lines: string[][] = []
  let last: number | undefined
  for (const { at, value } of points) {
    const x = round(((at - from) / (to - from)) * width)
    const y = round(height - (Math.min(value, top) / (top || 1)) * height)
    if (last === undefined || at - last > gap) lines.push([])
    lines.at(-1)?.push(`${x} ${y}`)
    last = at
  }
  // A reading with none beside it is a dot, which a line of no length draws.
  const path = lines.map((line) => `M${(line.length === 1 ? [...line, ...line] : line).join('L')}`).join('')
  return path
}
