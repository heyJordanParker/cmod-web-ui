import { useSyncExternalStore } from 'react'
import { mentionIdOf, sessionOf, withParents } from '../../shared/mentions.js'
import type { Session } from '../../shared/schemas.js'
import { queries, queryClient } from './query.js'

type Named = Session & { readonly parent?: string | undefined }

let from: readonly unknown[] = []

let names: readonly Named[] = []

let key = ''

/** What a post shows of the sessions: who speaks for each agent, under which title, and where it works. */
const keyOf = (sessions: readonly Named[]): string => {
  const agents = new Set(sessions.map(mentionIdOf))
  return JSON.stringify([sessions.map(({ id, title, agent, parent, project, cwd, repository, device }) => [id, title, agent, parent, project, cwd, repository, device?.id]).sort(), [...agents].sort().map((id) => sessionOf(id, sessions)?.id)])
}

function namesNow(): readonly Named[] {
  const [sessions, agents] = [queryClient.getQueryData(queries.sessions().queryKey), queryClient.getQueryData(queries.agents().queryKey)?.agents]
  if (from[0] === sessions && from[1] === agents) return names
  from = [sessions, agents]
  const next = withParents(sessions ?? [], agents ?? [])
  const nextKey = keyOf(next)
  if (nextKey !== key) [names, key] = [next, nextKey]
  return names
}

const watching = new Set<() => void>()

let stop: (() => void) | undefined

function watch(changed: () => void): () => void {
  watching.add(changed)
  stop ??= queryClient.getQueryCache().subscribe(({ type, query }) => {
    if (type !== 'updated' || query.queryKey[0] !== 'sessions') return
    const before = names
    if (namesNow() !== before) for (const each of [...watching]) each()
  })
  return () => {
    watching.delete(changed)
    if (watching.size > 0) return
    stop?.()
    stop = undefined
  }
}

/** The sessions as chips name them. It changes only when a name does, so a step of an agent redraws no post. */
export const useNames = (): readonly Named[] => useSyncExternalStore(watch, namesNow)
