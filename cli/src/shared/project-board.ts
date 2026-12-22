import type { BoardMessage } from './board.js'
import { isWaitingOnYou } from './blockers.js'

export const stages = ['triage', 'backlog', 'todo', 'design', 'review', 'build', 'verify'] as const

export type Stage = (typeof stages)[number]

/** The stages where a task with nobody on it is stuck. */
export const startedStages: ReadonlySet<string> = new Set<Stage>(['design', 'review', 'build', 'verify'])

/** A finished task, with when it finished and who finished it. */
export type Finished = { readonly message: BoardMessage; readonly at: string; readonly by: string }

export const doneMs = 24 * 60 * 60 * 1000

/** The column of an open task. One with no stage is not triaged yet, and one being released has only its closing left. */
export function stageOf({ labels }: Pick<BoardMessage, 'labels'>): Stage {
  const stage = labels['stage']
  if (stage === 'release') return 'verify'
  return stages.find((each) => each === stage) ?? 'triage'
}

const rank = ({ task }: BoardMessage) => (isWaitingOnYou(task) ? 0 : task?.claim != null ? 1 : 2)

/** Each stage's tasks: what waits on you, then what an agent holds, then the rest, the newest first in each. */
export function columnsOf(tasks: readonly BoardMessage[]): Record<Stage, BoardMessage[]> {
  const columns = Object.fromEntries(stages.map((stage) => [stage, [] as BoardMessage[]])) as Record<Stage, BoardMessage[]>
  for (const task of tasks) columns[stageOf(task)].push(task)
  for (const column of Object.values(columns)) column.sort((a, b) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt))
  return columns
}

type TaskEvent = { readonly type: string; readonly createdAt: string; readonly payload: { readonly id?: unknown; readonly by?: unknown }; readonly message?: BoardMessage | undefined }

const actorOf = (by: unknown) => (typeof by === 'object' && by !== null && 'actor' in by && typeof by.actor === 'string' ? by.actor : 'person')

/** The finished tasks after these events, in order. A task that opens again, or whose thread is deleted, is not finished. */
export function finishedAfter(finished: ReadonlyMap<string, Finished>, events: readonly TaskEvent[]): Map<string, Finished> {
  const now = new Map(finished)
  for (const { type, createdAt, payload, message } of events) {
    const id = typeof payload.id === 'string' ? payload.id : message?.id
    if (id === undefined) continue
    if (type === 'task.completed' && message !== undefined) now.set(id, { message, at: createdAt, by: actorOf(payload.by) })
    else if (type === 'task.reopened' || type === 'message.deleted') now.delete(id)
  }
  return now
}

/** What finished in the day before this time, the newest first. */
export const doneSince = (finished: Iterable<Finished>, now: number): Finished[] => [...finished].filter(({ at }) => now - Date.parse(at) < doneMs).sort((a, b) => b.at.localeCompare(a.at))
