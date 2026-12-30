import { useMutation, useQuery } from '@tanstack/react-query'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['usage'] })

export const useUsage = () => useQuery(queries.usage())

/** One table of what was spent. The one on screen stays while the next is read. */
export const useUsageTable = (query: Parameters<typeof queries.usageTable>[0]) => useQuery({ ...queries.usageTable(query), placeholderData: (before) => before })

/** Each account's requests by the hour. It is undefined while oneclaude can't tell. */
export const useRequests = () => useQuery(queries.requests()).data

export const useRetryAccount = (account: string) => useMutation({ mutationFn: () => read(api.usage.retry.$post({ json: { account } })), onSettled: refresh })

export const useResetAccount = (account: string) => useMutation({ mutationFn: () => read(api.usage.reset.$post({ json: { account } })), onSettled: refresh })

export const useOpenPanel = () => useMutation({ mutationFn: (page: 'dashboard' | 'sign-in') => read(api.usage.panel.$post({ json: { page } })) })

export const useOptimizeUsage = () => useMutation({ mutationFn: (session: string) => read(api.usage.optimize.$post({ json: { session } })) })
