import type { AskedPlaces } from '../shared/places.js'
import { filesOf } from './checkout.js'
import { FileIndex, type FoundFiles } from './file-index.js'
import { filesHolding, readChanged } from './file-search.js'

export type ToWorker = { readonly open: string } | { readonly roots: readonly string[] } | { readonly id: number; readonly asked: AskedPlaces; readonly from: number } | { readonly drop: number }

export type FromWorker = { readonly id: number; readonly answer?: Awaited<ReturnType<typeof filesHolding>>; readonly problem?: string } | { readonly isRead: true; readonly problem?: string }

declare const self: Worker

const tell = (message: FromWorker) => self.postMessage(message)

const problemOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const dropped = new Set<number>()

let index: FileIndex | undefined

let last: { readonly key: string; readonly found: FoundFiles } | undefined

let before: Promise<void> = Promise.resolve()

/** Lists the files here, because 90,000 names would stop the thread that answers every page for a second. */
async function read(roots: readonly string[]): Promise<void> {
  const checkouts = []
  for (const root of roots) checkouts.push({ root, files: (await filesOf(root)).filter((file) => !file.endsWith('/')) })
  await readChanged(index!, checkouts)
}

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
  else if ('roots' in data) void read(data.roots).then(() => tell({ isRead: true }), (error: unknown) => tell({ isRead: true, problem: problemOf(error) }))
  else before = before.then(() => answer(data.id, data.asked, data.from))
}
