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

const listed = new WeakMap<object, ThreadTitle>()

/** The newest 500 threads by their titles, which follow each change. The @ list holds these. */
export function useNewestTitles(): readonly ThreadTitle[] {
  const sessions = useMentionables()
  const newest = useQuery(queries.threads([], [])).data
  const named = useMemo(() => JSON.stringify(sessions.map(({ id, agent, title }) => [id, agent, title])), [sessions])
  return useMemo(
    () =>
      (newest?.threads ?? []).map((thread) => {
        const title = titleIn(thread.message, sessions, named)
        const kept = listed.get(thread)
        if (kept?.title === title) return kept
        const row: ThreadTitle = { id: thread.message.id, channel: thread.message.channel, title, at: (thread.last ?? thread.message).createdAt, stage: thread.message.labels['stage'] }
        listed.set(thread, row)
        return row
      }),
    [newest, sessions, named],
  )
}

const none: readonly ThreadTitle[] = []

const newerFirst = (a: ThreadTitle, b: ThreadTitle) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)

/** Every thread by its title, the newest first. Only the open menu of cmd+P holds it, because the server's list is a million letters. */
export function useThreadTitles(): readonly ThreadTitle[] {
  const newest = useNewestTitles()
  const all = useQuery(queries.titles()).data ?? none
  return useMemo(() => {
    const isListed = new Set(newest.map(({ id }) => id))
    return [...newest, ...all.filter(({ id }) => !isListed.has(id))].sort(newerFirst)
  }, [newest, all])
}
