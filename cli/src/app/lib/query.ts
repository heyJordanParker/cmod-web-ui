import { QueryClient, queryOptions } from '@tanstack/react-query'
import { api, read } from './api.js'

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: true, retry: 1 } } })

export const queries = {
  meta: () => queryOptions({ queryKey: ['meta'], queryFn: () => read(api.meta.$get()) }),
  sessions: () => queryOptions({ queryKey: ['sessions'], queryFn: () => read(api.sessions.$get()) }),
  session: (id: string) => queryOptions({ queryKey: ['session', id], queryFn: () => read(api.sessions[':id'].$get({ param: { id } })) }),
  messages: (id: string, last: number) => queryOptions({ queryKey: ['messages', id, last], queryFn: () => read(api.sessions[':id'].messages.$get({ param: { id }, query: { last: String(last) } })) }),
  waiting: (id: string) => queryOptions({ queryKey: ['waiting', id], queryFn: () => read(api.sessions[':id'].waiting.$get({ param: { id } })) }),
  role: (id: string) => queryOptions({ queryKey: ['role', id], queryFn: () => read(api.sessions[':id'].role.$get({ param: { id } })) }),
  options: (name: string) => queryOptions({ queryKey: ['options', name], queryFn: () => read(api.mods[':name'].options.$get({ param: { name: name as never } })) }),
  roles: () => queryOptions({ queryKey: ['role', 'all'], queryFn: () => read(api.roles.$get()) }),
  machines: () => queryOptions({ queryKey: ['machines'], queryFn: () => read(api.machines.$get()) }),
  candidates: () => queryOptions({ queryKey: ['machines', 'candidates'], queryFn: () => read(api.machines.candidates.$get()) }),
  usage: () => queryOptions({ queryKey: ['usage'], queryFn: () => read(api.usage.$get()) }),
  usageTable: (query: { readonly period: 'quarter' | 'month' | 'week' | 'yesterday' | 'today'; readonly by: 'account' | 'model' | 'agent' | 'project' | 'time'; readonly units: 'cost' | 'tokens' }) =>
    queryOptions({ queryKey: ['usage', 'table', query], queryFn: () => read(api.usage.table.$get({ query })) }),
  log: () => queryOptions({ queryKey: ['log'], queryFn: () => read(api.log.$get()) }),
  inbox: () => queryOptions({ queryKey: ['inbox'], queryFn: () => read(api.inbox.$get()) }),
  inboxItem: (id: string) => queryOptions({ queryKey: ['inbox', 'item', id], queryFn: () => read(api.inbox.items[':id'].$get({ param: { id } })) }),
  outbox: () => queryOptions({ queryKey: ['inbox', 'outbox'], queryFn: () => read(api.inbox.outbox.$get()) }),
  inboxFile: (id: string, path: string) => queryOptions({ queryKey: ['inbox', 'file', id, path], queryFn: () => read(api.inbox.items[':id'].file.$get({ param: { id }, query: { path } })) }),
  channels: () => queryOptions({ queryKey: ['board', 'channels'], queryFn: () => read(api.board.channels.$get()) }),
  threads: (channels: readonly string[], labels: readonly string[]) =>
    queryOptions({ queryKey: ['board', 'threads', channels, labels], queryFn: () => read(api.board.threads.$get({ query: { ...(channels.length === 0 ? {} : { channel: [...channels] }), ...(labels.length === 0 ? {} : { label: [...labels] }) } })) }),
  filters: () => queryOptions({ queryKey: ['filters'], queryFn: () => read(api.board.filters.$get()) }),
  thread: (id: string) => queryOptions({ queryKey: ['board', 'thread', id], queryFn: () => read(api.board.threads[':id'].$get({ param: { id } })) }),
}
