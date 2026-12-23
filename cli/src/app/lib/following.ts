import { useMemo } from 'react'
import { isFollowed } from '../../shared/activity.js'
import { useShown } from './pending.js'
import { queries } from './query.js'

/** The threads whose every new reply reaches the person. */
export function useFollowing(): ReadonlySet<string> {
  const { data } = useShown(queries.activity())
  return useMemo(() => new Set((data ?? []).filter(isFollowed).map((row) => row.thread)), [data])
}
