/** Every read and change of the Board's channels, threads, and posts that a screen makes. */
import { useMutation, useQuery } from '@tanstack/react-query'
import type { Channel, Rule } from '../../shared/board.js'
import { agentIn } from '../../shared/direct.js'
import { eachRow } from '../../shared/early.js'
import { api, read } from '../lib/api.js'
import { isCurrent, readAgain } from '../lib/lists.js'
import { change, useShown, type Draw } from '../lib/pending.js'
import { listedOf, queries, queryClient } from '../lib/query.js'

export { listedOf }

export const useChannels = () => useShown(queries.channels())

/** A thread, with the changes this page has made and not yet heard back about. */
export const useThread = (id: string) => useShown(queries.thread(id))

/** A thread as the server last had it. */
export const useServerThread = (id: string) => useQuery(queries.thread(id))

export const usePost = (id: string, isEnabled = true) => useShown({ ...queries.post(id), enabled: isEnabled })

/** A post as the server last had it. */
export const useServerPost = (id: string, isEnabled = true) => useQuery({ ...queries.post(id), enabled: isEnabled })

/* Who a mention can name. */

export const useSessions = () => useQuery(queries.sessions())

export const useAgents = () => useQuery(queries.agents())

export const useBoardNames = () => useQuery(queries.names())

export const useProjectWork = (owner: string, name: string) => useShown(queries.projectWork(owner, name))

export const useProjectFinished = (owner: string, name: string) => useShown(queries.projectFinished(owner, name))

/** Reads a thread a press is likely to open. */
export const prefetchThread = (id: string): void => void queryClient.prefetchQuery(queries.thread(id))

/** Reads a thread ahead of any press, unless this page holds it. */
export const readThreadAhead = (id: string): Promise<void> => queryClient.prefetchQuery({ ...queries.thread(id), staleTime: Infinity })

export const fetchThread = (id: string) => queryClient.fetchQuery(queries.thread(id))

export async function readThreadAgain(id: string): Promise<void> {
  await queryClient.cancelQueries({ queryKey: queries.thread(id).queryKey, exact: true })
  await queryClient.refetchQueries({ queryKey: queries.thread(id).queryKey, exact: true })
}

export const isThreadCurrent = (id: string): boolean => isCurrent(queries.thread(id).queryKey)

export const tellTyping = (id: string): void =>
  void read(api.board.threads[':id'].typing.$post({ param: { id } })).catch((error: unknown) => console.error(`cmod-web-ui could not tell the Board you type in ${id}: ${error instanceof Error ? error.message : String(error)}`))

/* What this page holds now, for a screen that can't be drawn or a press that must not wait. */

export const heldThread = (id: string) => queryClient.getQueryData(queries.thread(id).queryKey)

export const heldChannels = () => queryClient.getQueryData(queries.channels().queryKey)

/** The channel's own list of threads, and else the list of every channel. */
export const heldThreads = (channel: string) => queryClient.getQueryData(queries.threads([channel], []).queryKey) ?? queryClient.getQueryData(queries.threads([], []).queryKey)

export const heldProjectWork = (owner: string, name: string) => queryClient.getQueryData(queries.projectWork(owner, name).queryKey)

const refresh = () => Promise.all([readAgain(['board']), queryClient.invalidateQueries({ queryKey: ['sidebar'] })])

const inChannels = (path: string, to: (channel: Channel) => Channel | undefined): Draw[] => [{ key: queries.channels().queryKey, isExact: true, draw: (channels: readonly Channel[]) => eachRow(channels, (each) => (each.channel === path ? to(each) : each)) }]

const gone = () => undefined

/** Hono's client puts a parameter in the address as it is, and a direct message's path holds a slash. */
const inPath = (path: string) => ({ path: encodeURIComponent(path) })

export function useChannelActions() {
  const create = useMutation({ mutationFn: ({ path, rules }: { readonly path: string; readonly rules?: readonly Rule[] }) => read(api.board.channels.$post({ json: { path, ...(rules === undefined ? {} : { rules: [...rules] }) } })), onSettled: refresh })
  const rename = useMutation({ mutationFn: ({ path, to }: { readonly path: string; readonly to: string }) => change({ lane: `channel ${path}`, draws: inChannels(path, (each) => ({ ...each, channel: to })), refused: `#${path} not renamed`, send: () => read(api.board.channels[':path'].rename.$post({ param: inPath(path), json: { to } })) }) })
  const archive = useMutation({ mutationFn: (path: string) => change({ lane: `channel ${path}`, draws: inChannels(path, gone), refused: agentIn(path) === undefined ? `#${path} not archived` : 'Conversation not closed', send: () => read(api.board.channels[':path'].archive.$post({ param: inPath(path) })) }) })
  const remove = useMutation({ mutationFn: (path: string) => change({ lane: `channel ${path}`, draws: inChannels(path, gone), refused: `#${path} not deleted`, send: () => read(api.board.channels[':path'].$delete({ param: inPath(path) })) }) })
  const { error } = create
  return { create, rename, archive, remove, error }
}
