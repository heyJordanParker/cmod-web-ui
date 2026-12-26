import type { AskedPlaces } from '../shared/places.js'
import { FileIndex, type FoundFiles } from './file-index.js'
import { filesHolding, readChanged, type Listed } from './file-search.js'

export type ToWorker = { readonly open: string } | { readonly checkouts: readonly Listed[] } | { readonly id: number; readonly asked: AskedPlaces; readonly from: number } | { readonly drop: number }

export type FromWorker = { readonly id: number; readonly answer?: Awaited<ReturnType<typeof filesHolding>>; readonly problem?: string } | { readonly isRead: true; readonly problem?: string }

declare const self: Worker

const tell = (message: FromWorker) => self.postMessage(message)

const problemOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const dropped = new Set<number>()

let index: FileIndex | undefined

let last: { readonly key: string; readonly found: FoundFiles } | undefined

let before: Promise<void> = Promise.resolve()

async function answer(id: number, asked: AskedPlaces, from: number): Promise<void> {
  // Lets the word in that the page asks for something else by now.
  await new Promise((resolve) => setImmediate(resolve))
  if (dropped.delete(id)) return
  try {
    const key = JSON.stringify(asked)
    if (from === 0 || last?.key !== key) last = { key, found: index!.find(asked) }
    tell({ id, answer: await filesHolding(index!, asked, from, last.found) })
  } catch (error) {
    tell({ id, problem: problemOf(error) })
  }
}

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if ('open' in data) index = new FileIndex(data.open)
  else if ('drop' in data) dropped.add(data.drop)
  else if ('checkouts' in data) void readChanged(index!, data.checkouts).then(() => tell({ isRead: true }), (error: unknown) => tell({ isRead: true, problem: problemOf(error) }))
  else before = before.then(() => answer(data.id, data.asked, data.from))
}
