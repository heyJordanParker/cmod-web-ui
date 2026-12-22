import { z } from 'zod'
import { boardMessageSchema } from '../shared/board.js'
import { doneMs, doneSince, finishedAfter, type Finished } from '../shared/project-board.js'
import { call } from './cmod.js'

const eventsSchema = z.looseObject({
  events: z.array(z.looseObject({ type: z.string(), createdAt: z.string(), payload: z.record(z.string(), z.unknown()), message: boardMessageSchema.optional().catch(undefined) })),
  cursor: z.string(),
})

type Known = { readonly cursor: string; readonly finished: ReadonlyMap<string, Finished> }

/** The finished tasks of each channel, and the event they are read up to. */
const known = new Map<string, Promise<Known>>()

const firstLast = 1_000

const mostLast = 16_000

async function readDay(channel: string): Promise<Known> {
  for (let last = firstLast; ; last *= 2) {
    const { events, cursor } = await call(eventsSchema, 'cmod/Board', 'poll', [null, { channel, last }])
    const isWhole = events.length < last || Date.now() - Date.parse(events[0]?.createdAt ?? '') > doneMs
    if (isWhole || last >= mostLast) return { cursor, finished: finishedAfter(new Map(), events) }
  }
}

async function readOn({ cursor, finished }: Known, channel: string): Promise<Known> {
  const next = await call(eventsSchema, 'cmod/Board', 'poll', [null, { channel, after: cursor }])
  const now = doneSince(finishedAfter(finished, next.events).values(), Date.now())
  return { cursor: next.cursor, finished: new Map(now.map((each) => [each.message.id, each])) }
}

/** A channel's tasks finished in the past day, the newest first. The Board's tasks do not say who finished them or when, and its events do. */
export async function finishedIn(channel: string): Promise<Finished[]> {
  const before = known.get(channel)
  const read = before === undefined ? readDay(channel) : before.then((each) => readOn(each, channel))
  known.set(channel, read)
  read.catch(() => known.get(channel) === read && known.delete(channel))
  return doneSince((await read).finished.values(), Date.now())
}
