import { dehydrate, hydrate, type DehydratedState, type Query, type QueryClient } from '@tanstack/react-query'
import type { UseStore } from 'idb-keyval'
import { delMany, entries, setMany } from 'idb-keyval'

/**
 * The page keeps its answers for a day, and drops them all when this number changes. Raise it only when the page can no
 * longer read an answer it kept, which `tests/kept.test.ts` says through `bun run check`.
 */
export const keptVersion = '1'

type Answer = DehydratedState['queries'][number]

/** What is stored for each answer, under the hash of its query. */
export type KeptAnswer = { readonly version: string; readonly answer: Answer }

const standing = ({ state }: Answer) => `${state.dataUpdatedAt} ${state.isInvalidated}`

/** The answers that changed since they were stored. */
export const unkept = (answers: readonly Answer[], stored: ReadonlyMap<string, string>): readonly Answer[] => answers.filter((answer) => stored.get(answer.queryHash) !== standing(answer))

/** Splits what a browser stored into the answers this version can still use and the ones to delete. */
export function openKept(all: readonly (readonly [string, KeptAnswer])[], version: string, oldest: number): { readonly answers: readonly Answer[]; readonly old: readonly string[] } {
  const isUsed = ({ version: by, answer }: KeptAnswer) => by === version && answer.state.dataUpdatedAt >= oldest
  return { answers: all.filter(([, kept]) => isUsed(kept)).map(([, { answer }]) => answer), old: all.filter(([, kept]) => !isUsed(kept)).map(([hash]) => hash) }
}

type Keep = { readonly client: QueryClient; readonly store: () => UseStore; readonly isKept: (query: Query) => boolean; readonly age: number; readonly every: number }

/**
 * Puts the answers this browser kept back in the page, then stores each one that changes, on its own.
 * TanStack's own persister goes over every answer at each change, and writes them all as one value. With a day of
 * answers that froze every tab of the app, for a second at each new post of the open thread.
 */
export async function keepAnswers({ client, store, isKept, age, every }: Keep): Promise<void> {
  const failed = (error: unknown) => console.error(`cmod-web-ui kept no answers: ${error instanceof Error ? error.message : String(error)}`)
  const stored = new Map<string, string>()
  await entries<string, KeptAnswer>(store())
    .then((all) => {
      const { answers, old } = openKept(all, keptVersion, Date.now() - age)
      for (const answer of answers) stored.set(answer.queryHash, standing(answer))
      hydrate(client, { mutations: [], queries: [...answers] })
      return delMany([...old], store())
    })
    .catch(failed)
  let changed = new Set<Query>()
  let writing: ReturnType<typeof setTimeout> | undefined
  const write = async () => {
    const now = changed
    changed = new Set()
    writing = undefined
    const answers = unkept(dehydrate(client, { shouldDehydrateQuery: (query) => now.has(query) && query.state.status === 'success' && isKept(query) }).queries, stored)
    await setMany(answers.map((answer) => [answer.queryHash, { version: keptVersion, answer } satisfies KeptAnswer]), store())
    for (const answer of answers) stored.set(answer.queryHash, standing(answer))
  }
  client.getQueryCache().subscribe(({ type, query }) => {
    if (type !== 'updated') return
    changed.add(query)
    writing ??= setTimeout(() => void write().catch(failed), every)
  })
}
