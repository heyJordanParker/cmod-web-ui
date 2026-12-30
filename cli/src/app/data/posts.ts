import { useQueries, useQuery } from '@tanstack/react-query'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export const useThread = (id: string | undefined) => useQuery({ ...queries.thread(id ?? ''), enabled: id !== undefined })

export const useShownPost = (id: string) => useShown(queries.post(id))

export const usePosts = (ids: readonly string[]) => useQueries({ queries: ids.map((id) => queries.post(id)) })

/** Every text a post had, the oldest first. */
export const useVersions = (id: string, enabled = true) => useQuery({ ...queries.versions(id), enabled })
