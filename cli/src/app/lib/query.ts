import { QueryClient, queryOptions } from '@tanstack/react-query'
import { api, read } from './api.js'

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: true, retry: 1 } } })

export const queries = {
  meta: () => queryOptions({ queryKey: ['meta'], queryFn: () => read(api.meta.$get()) }),
  sessions: () => queryOptions({ queryKey: ['sessions'], queryFn: () => read(api.sessions.$get()) }),
  session: (id: string) => queryOptions({ queryKey: ['session', id], queryFn: () => read(api.sessions[':id'].$get({ param: { id } })) }),
  messages: (id: string) => queryOptions({ queryKey: ['messages', id], queryFn: () => read(api.sessions[':id'].messages.$get({ param: { id }, query: { last: '300' } })) }),
  turnMessages: (id: string, turn: string) => queryOptions({ queryKey: ['messages', id, turn], queryFn: () => read(api.sessions[':id'].messages.$get({ param: { id }, query: { turn } })) }),
  history: (id: string) => queryOptions({ queryKey: ['history', id], queryFn: () => read(api.sessions[':id'].history.$get({ param: { id } })) }),
  parts: (place: string) => queryOptions({ queryKey: ['parts', place], queryFn: () => read(api.ui[':place'].parts.$get({ param: { place } })) }),
  computer: () => queryOptions({ queryKey: ['computer'], queryFn: () => read(api.ui.computer.$get()) }),
  drawing: (place: string, mod: string, id: string, columns: number) =>
    queryOptions({ queryKey: ['drawing', place, mod, id, columns], queryFn: () => read(api.ui[':place'].draw.$get({ param: { place }, query: { mod, id, columns: String(columns) } })) }),
  options: (name: string) => queryOptions({ queryKey: ['options', name], queryFn: () => read(api.mods[':name'].options.$get({ param: { name: name as never } })) }),
  machines: () => queryOptions({ queryKey: ['machines'], queryFn: () => read(api.machines.$get()) }),
  candidates: () => queryOptions({ queryKey: ['machines', 'candidates'], queryFn: () => read(api.machines.candidates.$get()) }),
  usage: () => queryOptions({ queryKey: ['usage'], queryFn: () => read(api.usage.$get()) }),
  usageTable: (query: { readonly period: 'quarter' | 'month' | 'week' | 'yesterday' | 'today'; readonly by: 'account' | 'model' | 'agent' | 'project' | 'time'; readonly units: 'cost' | 'tokens' }) =>
    queryOptions({ queryKey: ['usage', 'table', query], queryFn: () => read(api.usage.table.$get({ query })) }),
  log: () => queryOptions({ queryKey: ['log'], queryFn: () => read(api.log.$get()) }),
}
