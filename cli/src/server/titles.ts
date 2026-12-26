import { z } from 'zod'
import { person } from '../shared/account.js'
import type { BoardMessage } from '../shared/board.js'
import type { ThreadTitle } from '../shared/known.js'
import { actAs } from './account.js'
import { app } from './callers.js'
import { call } from './cmod.js'

const titledSchema = z.object({ id: z.string(), channel: z.string(), title: z.string(), createdAt: z.string(), labels: z.record(z.string(), z.string()) })

const pageSchema = z.object({ older: z.string().nullable(), threads: z.array(z.object({ message: titledSchema, last: z.object({ createdAt: z.string() }).nullable() })) })

let titles: Promise<Map<string, ThreadTitle>> | undefined

/** The title of every thread, read once and then kept by the Board's events, because the list a page holds ends at the newest 500. */
export function titlesNow(): Promise<Map<string, ThreadTitle>> {
  if (titles !== undefined) return titles
  const reading = readTitles()
  titles = reading
  reading.catch(() => {
    if (titles === reading) titles = undefined
  })
  return reading
}

async function readTitles(): Promise<Map<string, ThreadTitle>> {
  const found = new Map<string, ThreadTitle>()
  for (let before: string | undefined; ; ) {
    const page = await call(pageSchema, 'cmod/Board', 'threads', [actAs(person, app), { limit: 500, ...(before === undefined ? {} : { before }) }])
    for (const { message, last } of page.threads) found.set(message.id, { id: message.id, channel: message.channel, title: message.title, at: (last ?? message).createdAt, stage: message.labels['stage'] })
    if (page.older === null) return found
    before = page.older
  }
}

/** Brings the title of a changed thread up to date. It waits for a read under way, which may have missed the change. */
export function changeTitle(message: BoardMessage): void {
  void titles?.then(
    (kept) => {
      const { success, data } = titledSchema.safeParse(message)
      if (!success) return
      const before = kept.get(message.thread)
      const isFirst = message.id === message.thread
      if (isFirst && message.deleted) return void kept.delete(message.thread)
      if (!isFirst && before === undefined) return
      const at = before !== undefined && before.at > data.createdAt ? before.at : data.createdAt
      kept.set(message.thread, isFirst ? { id: data.id, channel: data.channel, title: data.title, at, stage: data.labels['stage'] } : { ...before!, at })
    },
    () => undefined,
  )
}
