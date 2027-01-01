import { create } from 'zustand'
import { better, mentionIdOf, withParents } from '../../shared/mentions.js'
import type { Session } from '../../shared/schemas.js'
import { queries, queryClient } from './query.js'

type Named = Session & { readonly parent?: string | undefined }

let from: readonly unknown[] = []

let names: readonly Named[] = []

let snapshot: readonly Named[] = []

let speakers = new Map<string, string>()

const sameNamed = (a: Named, b: Named): boolean =>
  a.id === b.id &&
  a.title === b.title &&
  a.agent === b.agent &&
  a.parent === b.parent &&
  a.project === b.project &&
  a.cwd === b.cwd &&
  a.repository === b.repository &&
  a.device?.id === b.device?.id

/** The one session that speaks for each agent, in a single pass. */
function speakersOf(sessions: readonly Named[]): Map<string, string> {
  const best = new Map<string, Named>()
  for (const session of sessions) {
    const id = mentionIdOf(session)
    const held = best.get(id)
    if (held === undefined || better(session, held)) best.set(id, session)
  }
  const ids = new Map<string, string>()
  for (const [agent, session] of best) ids.set(agent, session.id)
  return ids
}

function isSameNames(next: readonly Named[], nextSpeakers: Map<string, string>): boolean {
  if (next.length !== snapshot.length || nextSpeakers.size !== speakers.size) return false
  for (const [agent, id] of nextSpeakers) if (speakers.get(agent) !== id) return false
  const byId = new Map(snapshot.map((each) => [each.id, each]))
  for (const session of next) {
    const prior = byId.get(session.id)
    if (prior === undefined || !sameNamed(prior, session)) return false
  }
  return true
}

function namesNow(): readonly Named[] {
  const [sessions, agents] = [queryClient.getQueryData(queries.sessions().queryKey), queryClient.getQueryData(queries.agents().queryKey)?.agents]
  if (from[0] === sessions && from[1] === agents) return names
  from = [sessions, agents]
  const next = withParents(sessions ?? [], agents ?? [])
  const nextSpeakers = speakersOf(next)
  if (!isSameNames(next, nextSpeakers)) [names, snapshot, speakers] = [next, next, nextSpeakers]
  return names
}

const useNamed = create(() => ({ names: namesNow() }))

queryClient.getQueryCache().subscribe(({ type, query }) => {
  if ((type === 'added' || type === 'updated') && (query.queryKey[0] === 'sessions' || query.queryKey[0] === 'agents') && namesNow() !== useNamed.getState().names) useNamed.setState({ names })
})

/** The sessions as chips name them. It changes only when a name does, so a step of an agent redraws no post. */
export const useNames = (): readonly Named[] => useNamed((state) => state.names)
