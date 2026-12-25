import { isThreadList, isThreadsList, filterOf, threadList } from '../shared/changes.js'
import type { BoardThreads } from '../shared/board.js'
import { isDynamic } from './channels.js'
import { readAfter } from './held.js'
import { forgetMarks } from './marks.js'
import { raiseNumber } from './number.js'

const person: ReadonlySet<string> = new Set(['activity', 'marks'])

const live: ReadonlySet<string> = new Set(['sessions', 'agents'])

/** What a page writes for itself, which no answer it draws early waits for. */
const own = /^\/api\/(?:account|drafts|picks|faults|board\/attachments|board\/threads\/[^/]+\/typing)(?:\/|$)/

/** Whether a write to this thread can change this list: it holds the thread, or it filters by more than its channel. */
function mayHold(list: string, now: unknown, thread: string | undefined): boolean {
  if (isThreadList(list)) return thread === undefined || list === threadList(thread)
  if (!isThreadsList(list)) return person.has(list)
  const { channels, labels } = filterOf(list)
  return thread === undefined || labels.length > 0 || channels.some(isDynamic) || (now as BoardThreads | undefined)?.threads.some(({ message }) => message.id === thread) !== false
}

/** Gives an accepted write its number, and reads again each list it can change. The others hold it already. */
export function accepted(path: string): number | undefined {
  if (own.test(path)) return undefined
  const number = raiseNumber()
  if (!path.startsWith('/api/board/')) readAfter(number, (list) => live.has(list))
  else {
    const thread = /th_[^/-]+/.exec(path)?.[0]
    forgetMarks(thread)
    if (thread === undefined && path.startsWith('/api/board/artifacts/')) readAfter(number, () => false)
    else if (path.endsWith('/read') && path.startsWith('/api/board/threads/')) readAfter(number, (list) => list === 'marks' || (thread !== undefined && list === threadList(thread)))
    else if (path.startsWith('/api/board/inbox/')) readAfter(number, (list) => person.has(list) || (thread !== undefined && list === threadList(thread)))
    else if (path === '/api/board/sidebar') readAfter(number, () => false)
    else readAfter(number, (list, now) => mayHold(list, now, thread))
  }
  return number
}
