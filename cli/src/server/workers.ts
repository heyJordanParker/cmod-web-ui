import { mkdir, rename } from 'node:fs/promises'
import { dirname } from 'node:path'
import { z } from 'zod'
import { hereId, runCmod } from './cmod.js'

/** Which agent a session ran as, and where, on whichever machine. */
export const workerSchema = z.object({ id: z.string(), agent: z.string().optional(), agentType: z.string().optional(), project: z.string(), cwd: z.string(), repository: z.string().optional(), lastAt: z.string(), device: z.string() })

export type SessionPlace = z.infer<typeof workerSchema>

type Listed = Omit<SessionPlace, 'device'> & { readonly device?: { readonly id: string } | undefined }

const listedSchema = z.array(workerSchema.omit({ device: true }).extend({ device: z.object({ id: z.string() }).optional() }))

const keptSchema = z.object({ at: z.string(), workers: z.array(workerSchema) })

/** The one record of every session's agent and folder. A session that ended stays, because its posts still show its agent. */
const held = new Map<string, SessionPlace>()

/** Puts sessions in the record, and says whether one of them is new or runs as another agent. */
export function withSessions(record: Map<string, SessionPlace>, sessions: readonly Listed[], here: string): boolean {
  let isChanged = false
  for (const { id, agent, agentType, project, cwd, repository, lastAt, device } of sessions) {
    const before = record.get(id)
    if (before !== undefined && before.lastAt > lastAt) continue
    const next = { id, agent, agentType, project, cwd, repository, lastAt, device: device?.id ?? here }
    isChanged ||= before === undefined || (['agent', 'agentType', 'project', 'cwd', 'repository', 'device'] as const).some((key) => before[key] !== next[key])
    record.set(id, next)
  }
  return isChanged
}

let opened: () => void = () => undefined

const firstSessions = new Promise<void>((resolve) => {
  opened = resolve
})

/** Takes in the sessions that run now. */
export async function noticeSessions(sessions: readonly Listed[]): Promise<void> {
  withSessions(held, sessions, await hereId())
  opened()
}

/** Every session known by now, the one that worked last at the end. It never waits for the whole history, which takes cmod longer than it lets one call take. */
export async function workersNow(): Promise<readonly SessionPlace[]> {
  await firstSessions
  return [...held.values()].toSorted((a, b) => a.lastAt.localeCompare(b.lastAt))
}

const dayMs = 24 * 3_600_000

const askAgainMs = 5 * 60_000

/** Reads the sessions that ended: once from cmod, and from this file after a restart, with what came since. */
export async function followHistory(file: string, changed: () => void): Promise<void> {
  const here = await hereId()
  const kept = await Bun.file(file).json().then((value: unknown) => keptSchema.safeParse(value).data, () => undefined)
  if (kept !== undefined && withSessions(held, kept.workers.map((each) => ({ ...each, device: { id: each.device } })), here)) changed()
  const at = new Date().toISOString()
  const since = kept === undefined ? [] : ['--since', new Date(Date.parse(kept.at) - dayMs).toISOString().slice(0, 10)]
  try {
    const listed = listedSchema.parse(JSON.parse(await runCmod(['sessions', 'list', '--every-project', '--json', '--timeout', '10m', ...since])))
    if (withSessions(held, listed, here)) changed()
    await mkdir(dirname(file), { recursive: true })
    await Bun.write(`${file}.next`, JSON.stringify({ at, workers: [...held.values()] }))
    await rename(`${file}.next`, file)
  } catch (error) {
    console.error(`cmod-web-ui could not read which agents ran before, and asks again in 5 minutes: ${error instanceof Error ? error.message : String(error)}`)
    setTimeout(() => void followHistory(file, changed), askAgainMs)
  }
}
