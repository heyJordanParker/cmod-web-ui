import type { BoardMessage } from './board.js'
import { isWaitingOnYou } from './blockers.js'

export const stages = ['triage', 'backlog', 'todo', 'design', 'review', 'build', 'verify'] as const

export type Stage = (typeof stages)[number]

/** The stages where a task with nobody on it is stuck. */
export const startedStages: ReadonlySet<string> = new Set<Stage>(['design', 'review', 'build', 'verify'])

/** A finished task, with when it finished and who finished it. */
export type Finished = { readonly message: BoardMessage; readonly at: string; readonly by: string }

const doneMs = 24 * 60 * 60 * 1000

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

/** The completed tasks, the newest finished first. */
export const finishedOf = (tasks: readonly BoardMessage[]): Finished[] =>
  tasks
    .flatMap((message) => (message.task?.state === 'completed' && message.task.closed != null ? [{ message, at: message.task.closed.at, by: message.task.closed.by }] : []))
    .sort((a, b) => b.at.localeCompare(a.at))

/** The tasks completed in the day before this time, the newest first. */
export const doneSince = (tasks: readonly BoardMessage[], now: number): Finished[] => finishedOf(tasks).filter(({ at }) => now - Date.parse(at) < doneMs)
