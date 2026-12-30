/** What this page holds from outside the Board, for a screen that can't be drawn. */
import { queries, queryClient } from '../lib/query.js'

export const heldSessions = () => queryClient.getQueryData(queries.sessions().queryKey)

export const heldFile = (path: string, from: string | undefined) => queryClient.getQueryData(queries.file(path, from).queryKey)

export const heldUnder = (key: readonly unknown[]): unknown[] => queryClient.getQueriesData({ queryKey: key }).flatMap(([, data]) => (data === undefined ? [] : [data]))
