import type { BoardMessage, BoardThreads } from './board.js'

const versionOf = (message: BoardMessage | null): number => (typeof message?.['version'] === 'number' ? message['version'] : 0)

/** An unfiltered list of threads after a message changed: the message goes in the row of its thread. */
export function listedAfter(list: BoardThreads, channels: readonly string[], event: string, message: BoardMessage): BoardThreads {
  const at = list.threads.findIndex((each) => each.message.id === message.thread)
  const row = list.threads[at]
  const withRow = (next: BoardThreads['threads'][number]) => ({ ...list, threads: list.threads.with(at, next) })
  if (message.re === null) {
    if (row === undefined) return event === 'message.posted' && !message.deleted && (channels.length === 0 || channels.includes(message.channel)) ? { ...list, threads: [...list.threads, { message, replies: 0, last: null, statuses: [] }] } : list
    if (message.deleted || (channels.length > 0 && !channels.includes(message.channel))) return { ...list, threads: list.threads.toSpliced(at, 1) }
    return versionOf(message) > versionOf(row.message) ? withRow({ ...row, message }) : list
  }
  if (row === undefined || versionOf(message) <= versionOf(row.last)) return list
  if (event === 'message.posted') return withRow({ ...row, replies: row.replies + 1, last: message })
  return row.last?.id === message.id ? withRow({ ...row, last: message }) : list
}
