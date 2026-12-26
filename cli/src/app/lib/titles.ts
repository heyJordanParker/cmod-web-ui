import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { ThreadTitle } from '../../shared/known.js'
import { useMentionables } from '../components/mention.js'
import { queries } from './query.js'
import { titleOf } from './text.js'

type Titled = Parameters<typeof titleOf>

/** A thread's title, made once for each version of its post and for the names in use, because every session's news comes with the same ones. */
const titles = new WeakMap<object, { readonly named: string; readonly title: string }>()

function titleIn(message: { readonly text: string; readonly references?: Titled[2] }, sessions: Titled[1], named: string): string {
  const kept = titles.get(message)
  if (kept?.named === named) return kept.title
  const title = titleOf(message.text, sessions, message.references)
  titles.set(message, { named, title })
  return title
}

const none: readonly ThreadTitle[] = []

/** Every thread by its title, the newest first. The list of threads follows each change and ends at the newest 500, and the server names the rest. */
export function useThreadTitles(): readonly ThreadTitle[] {
  const sessions = useMentionables()
  const newest = useQuery(queries.threads([], [])).data
  const all = useQuery(queries.titles()).data ?? none
  const named = useMemo(() => JSON.stringify(sessions.map(({ id, agent, title }) => [id, agent, title])), [sessions])
  return useMemo(() => {
    const rows = (newest?.threads ?? []).map(({ message, last }): ThreadTitle => ({ id: message.id, channel: message.channel, title: titleIn(message, sessions, named), at: (last ?? message).createdAt, stage: message.labels['stage'] }))
    const isListed = new Set(rows.map(({ id }) => id))
    return [...rows, ...all.filter(({ id }) => !isListed.has(id))].sort((a, b) => b.at.localeCompare(a.at))
  }, [newest, all, sessions, named])
}
