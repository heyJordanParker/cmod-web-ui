/** Every read of Activity and the read marks that a screen makes. */
import { useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'

export type ActivityList = Parameters<typeof queries.activityList>[0]

export const useMarks = () => useShown(queries.readMarks())

export const useActivity = () => useShown(queries.activity())

export const useActivityList = (list: ActivityList, isEnabled = true) => useShown({ ...queries.activityList(list), enabled: isEnabled })

export function prefetchActivityLists(): void {
  for (const list of ['all', 'saved', 'snoozed', 'done'] as const) void queryClient.prefetchQuery(queries.activityList(list))
}

export const heldActivity = () => queryClient.getQueryData(queries.activity().queryKey)
