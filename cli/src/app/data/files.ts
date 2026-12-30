import { useQuery } from '@tanstack/react-query'
import { queries } from '../lib/query.js'

export type Opened = Awaited<ReturnType<NonNullable<ReturnType<typeof queries.file>['queryFn']>>>

type AskedThread = Parameters<typeof queries.changes>[3]

/** A path, with the file it was before while the next one is read. */
export const useFile = (path: string, from: string | undefined) => useQuery({ ...queries.file(path, from), placeholderData: (before) => before })

export const useTree = (on: string, root: string, enabled: boolean) => useQuery({ ...queries.tree(on, root), enabled })

export const useChanges = (on: string, root: string, inside: string, thread: AskedThread, enabled: boolean) => useQuery({ ...queries.changes(on, root, inside, thread), enabled })

export const useDiff = (on: string, root: string, what: string, thread: AskedThread, isEverySpace: boolean, enabled: boolean) => useQuery({ ...queries.diff(on, root, what, thread, isEverySpace), enabled })

/** Where this computer holds each repository. */
export const useCheckouts = (enabled: boolean) => useQuery({ ...queries.looks(), enabled }).data?.checkouts
