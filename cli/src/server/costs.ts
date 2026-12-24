import { z } from 'zod'
import { costsOf, shortHash, type Cost } from '../shared/project.js'
import { runCmod } from './cmod.js'

const keptMs = 10 * 60_000

const hourMs = 60 * 60_000

const pageSchema = z.looseObject({ rows: z.array(z.looseObject({ group: z.record(z.string(), z.string()), input: z.number(), output: z.number(), cacheRead: z.number(), cacheCreation: z.number(), activeMs: z.number() })) })

/** What each commit or task took, and when that was read. */
export type Costs = { readonly at: number; readonly of: Readonly<Record<string, Cost>> }

/** When the first work on what a list shows began, and when the newest of it was made. */
export type Shown = { readonly from: number; readonly newest: number }

const held = new Map<string, Costs>()

const reading = new Map<string, Promise<void>>()

/** The work is still going on for up to an hour after a commit, so a read counts for good once it is an hour younger than all it covers. */
export const isDue = (last: number | undefined, newest: number, now: number) => last === undefined || (now - last > keptMs && last - newest < hourMs)

/** Runs the command, because a call to `cmod/Telemetry` ends after 30 seconds, and a sum of two days takes longer on a busy Mac. */
async function read(key: string, by: 'commit' | 'task', from: number, project: string | undefined) {
  const at = Date.now()
  const printed = await runCmod(['telemetry', 'sum', '--by', by, '--since', new Date(from - hourMs).toISOString(), ...(project === undefined ? [] : ['--project', project]), '--json'])
  const costs = costsOf(pageSchema.parse(JSON.parse(printed)).rows, by)
  held.set(key, { at, of: by === 'commit' ? Object.fromEntries(Object.entries(costs).map(([sha, cost]) => [shortHash(sha), cost])) : costs })
}

function now(key: string, by: 'commit' | 'task', shown: Shown | undefined, project?: string): Costs | null {
  const last = held.get(key)
  if (shown !== undefined && isDue(last?.at, shown.newest, Date.now()) && !reading.has(key)) {
    reading.set(key, read(key, by, shown.from, project).catch((error: unknown) => console.error(`cmod-web-ui could not read the cost of each ${by} of ${key}: ${error instanceof Error ? error.message : String(error)}`)).finally(() => reading.delete(key)))
  }
  return last ?? null
}

/** The costs of a project's commits as read last, at once. A read that is due runs behind the answer. */
export const commitCosts = (project: string, shown: Shown | undefined) => now(`commits of ${project}`, 'commit', shown, project)

/** The costs of a project's tasks. They count the agents of every project, because a review or an update of another machine is work on the task too. */
export const taskCosts = (project: string, shown: Shown | undefined) => now(`tasks of ${project}`, 'task', shown)
