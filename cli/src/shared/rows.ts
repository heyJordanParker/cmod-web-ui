import { keyOf } from './project.js'
import type { Session } from './schemas.js'

export type Group = 'needs' | 'replied' | 'working' | 'idle'

export const groupOrder: readonly Group[] = ['needs', 'replied', 'working', 'idle']

export const groupTitles: Readonly<Record<Group, string>> = { needs: 'Needs you', replied: 'Replied', working: 'Working', idle: 'Idle' }

export type Row = {
  readonly session: Session
  readonly group: Group
  readonly reason: string
  readonly at: string
  readonly isUnread: boolean
  readonly project: string
}

export const folderNameOf = (path: string) => path.split('/').filter((part) => part !== '').at(-1) ?? path

/** The repository a session works in, which its sidebar row stands under, or its folder when it is in none. */
export const projectNameOf = ({ repository, cwd }: { readonly repository?: string | undefined; readonly cwd: string }) => keyOf(repository)?.split('/').at(-1) ?? folderNameOf(cwd)

/** The line that asks, of a question cmod gives with everything its dialog says. */
export function askedIn(question: string): string {
  const lines = question.split('\n').map((line) => line.trim()).filter((line) => line !== '')
  return lines.findLast((line) => line.endsWith('?')) ?? lines[0] ?? ''
}

const stoppedRunning = 'Stopped, and a command still runs in its terminal'

export function waitOf(session: Session): string | undefined {
  if (session.process?.status !== 'waiting') return undefined
  const waiting = session.waitingFor
  if (waiting?.tool !== undefined) return `Wants to run ${waiting.tool}`
  if (waiting?.question !== undefined) return `Asks: ${askedIn(waiting.question)}`
  const dialog = waiting?.dialog
  return dialog === 'permission prompt' ? 'Wants permission to run a tool' : dialog === 'input needed' ? 'Asks you a question' : `Waits on ${dialog ?? 'you'} in its terminal`
}

export const isWorking = (session: Session) => session.process?.status === 'running' || (session.process?.status === 'waiting' && session.openCall !== undefined)

export function rowOf(session: Session): Row {
  const wait = waitOf(session)
  const ended = isWorking(session) ? undefined : session.lastTurn
  const isUnread = ended !== undefined && (session.visitedAt === undefined || session.visitedAt < ended.at)
  const reply = session.lastTurn?.reply ?? ''
  const isStillRunning = ended?.reason === 'stopped' && session.process?.status === 'ready' && session.process.hasBackgroundWork === true
  const [group, reason]: readonly [Group, string] =
    wait !== undefined
      ? ['needs', wait]
      : ended !== undefined && ended.reason !== 'answered' && isUnread
        ? ['needs', isStillRunning ? stoppedRunning : ended.reason === 'stopped' ? 'Stopped before it answered' : `Failed: ${ended.failure ?? 'the turn ended on an error'}`]
        : isWorking(session)
          ? ['working', session.openCall === undefined ? 'Thinking' : `${session.openCall.tool}: ${session.openCall.summary}`]
          : ended?.reason === 'answered' && isUnread
            ? ['replied', reply]
            : ['idle', isStillRunning ? stoppedRunning : reply === '' ? 'No reply yet' : reply]
  const at = [session.lastAt, ended?.at ?? ''].reduce((latest, each) => (each > latest ? each : latest), '')
  return { session, group, reason, at, isUnread: isUnread && (group === 'needs' || group === 'replied'), project: projectNameOf(session) }
}

export function rowsOf(sessions: readonly Session[]): Row[] {
  return sessions
    .map(rowOf)
    .sort((first, second) => groupOrder.indexOf(first.group) - groupOrder.indexOf(second.group) || second.at.localeCompare(first.at))
}
