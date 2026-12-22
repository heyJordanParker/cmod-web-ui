import { QueryClient, queryOptions } from '@tanstack/react-query'
import { api, read } from './api.js'

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, gcTime: 24 * 3_600_000, refetchOnWindowFocus: true, retry: 1 } } })

const readThreads = (channels: readonly string[], labels: readonly string[]) => read(api.board.threads.$get({ query: { ...(channels.length === 0 ? {} : { channel: [...channels] }), ...(labels.length === 0 ? {} : { label: [...labels] }) } }))

type Threads = Awaited<ReturnType<typeof readThreads>>

const readThread = (id: string) => read(api.board.threads[':id'].$get({ param: { id } }))

type Thread = Awaited<ReturnType<typeof readThread>>

export const queries = {
  meta: () => queryOptions({ queryKey: ['meta'], queryFn: () => read(api.meta.$get()) }),
  sessions: () => queryOptions({ queryKey: ['sessions'], queryFn: () => read(api.sessions.$get()) }),
  agents: () => queryOptions({ queryKey: ['sessions', 'agents'], queryFn: () => read(api.agents.$get()) }),
  projectSections: () => queryOptions({ queryKey: ['sidebar', 'projects'], queryFn: () => read(api.agents.sections.$get()) }),
  session: (id: string) => queryOptions({ queryKey: ['session', id], queryFn: () => read(api.sessions[':id'].$get({ param: { id } })) }),
  messages: (id: string, last: number, holding?: string) => queryOptions({ queryKey: ['messages', id, last, ...(holding === undefined ? [] : [holding])], queryFn: () => read(api.sessions[':id'].messages.$get({ param: { id }, query: { last: String(last), ...(holding === undefined ? {} : { holding }) } })) }),
  mail: (id: string, mail: number) => queryOptions({ queryKey: ['mail', id, mail], queryFn: () => read(api.sessions[':id'].mail[':mail'].$get({ param: { id, mail: String(mail) } })) }),
  waiting: (id: string) => queryOptions({ queryKey: ['waiting', id], queryFn: () => read(api.sessions[':id'].waiting.$get({ param: { id } })) }),
  role: (id: string) => queryOptions({ queryKey: ['role', id], queryFn: () => read(api.sessions[':id'].role.$get({ param: { id } })) }),
  options: (name: string) => queryOptions({ queryKey: ['options', name], queryFn: () => read(api.mods[':name'].options.$get({ param: { name: name as never } })) }),
  file: (path: string, from: string | undefined) => queryOptions({ queryKey: ['file', path, from ?? ''], queryFn: () => read(api.files.$get({ query: { path, from } })), retry: false }),
  versions: (id: string) => queryOptions({ queryKey: ['board', 'versions', id], queryFn: () => read(api.board.messages[':id'].versions.$get({ param: { id } })), staleTime: 0, retry: false }),
  skills: () => queryOptions({ queryKey: ['skills'], queryFn: () => read(api.skills.$get()) }),
  agentsAt: (machine: string, folder: string) => queryOptions({ queryKey: ['skills', 'agents', machine, folder], queryFn: () => read(api.skills.agents.$get({ query: { machine, folder } })), enabled: folder !== '' }),
  roles: () => queryOptions({ queryKey: ['role', 'all'], queryFn: () => read(api.roles.$get()) }),
  instructions: (kind: 'agents' | 'skills') => queryOptions({ queryKey: ['instructions', kind], queryFn: () => read(api.instructions[':kind'].$get({ param: { kind } })) }),
  instruction: (kind: 'agents' | 'skills', name: string) => queryOptions({ queryKey: ['instructions', kind, name], queryFn: () => read(api.instructions[':kind'][':name'].$get({ param: { kind, name } })), staleTime: 0 }),
  machines: () => queryOptions({ queryKey: ['machines'], queryFn: () => read(api.machines.$get()) }),
  candidates: () => queryOptions({ queryKey: ['machines', 'candidates'], queryFn: () => read(api.machines.candidates.$get()) }),
  usage: () => queryOptions({ queryKey: ['usage'], queryFn: () => read(api.usage.$get()) }),
  usageTable: (query: { readonly period: 'quarter' | 'month' | 'week' | 'yesterday' | 'today'; readonly by: 'account' | 'model' | 'agent' | 'project' | 'time'; readonly units: 'cost' | 'tokens' }) =>
    queryOptions({ queryKey: ['usage', 'table', query], queryFn: () => read(api.usage.table.$get({ query })) }),
  log: () => queryOptions({ queryKey: ['log'], queryFn: () => read(api.log.$get()) }),
  channels: () => queryOptions({ queryKey: ['board', 'channels'], queryFn: () => read(api.board.channels.$get()) }),
  threads: (channels: readonly string[], labels: readonly string[]) =>
    queryOptions({
      queryKey: ['board', 'threads', channels, labels],
      queryFn: () => readThreads(channels, labels),
      placeholderData: () => {
        if (channels.length === 0 || labels.length > 0) return undefined
        const every = queryClient.getQueryData<Threads>(['board', 'threads', [], []])
        return every === undefined ? undefined : { ...every, threads: every.threads.filter((each) => channels.includes(each.message.channel)) }
      },
    }),
  sidebar: () => queryOptions({ queryKey: ['sidebar'], queryFn: () => read(api.board.sidebar.$get()) }),
  project: (owner: string, name: string) => queryOptions({ queryKey: ['project', owner, name], queryFn: () => read(api.projects[':owner'][':name'].$get({ param: { owner, name } })) }),
  projectAgents: (owner: string, name: string) => queryOptions({ queryKey: ['sessions', 'project', owner, name], queryFn: () => read(api.projects[':owner'][':name'].agents.$get({ param: { owner, name } })) }),
  projectTokens: (owner: string, name: string) => queryOptions({ queryKey: ['usage', 'project', owner, name], queryFn: () => read(api.projects[':owner'][':name'].tokens.$get({ param: { owner, name } })), refetchInterval: 60_000 }),
  projectCommits: (owner: string, name: string) => queryOptions({ queryKey: ['project', owner, name, 'commits'], queryFn: () => read(api.projects[':owner'][':name'].commits.$get({ param: { owner, name } })), refetchInterval: 60_000 }),
  projectWork: (owner: string, name: string) => queryOptions({ queryKey: ['board', 'project', owner, name], queryFn: () => read(api.projects[':owner'][':name'].work.$get({ param: { owner, name } })) }),
  readMarks: () => queryOptions({ queryKey: ['board', 'inbox'], queryFn: () => read(api.board.inbox.$get()) }),
  activity: () => queryOptions({ queryKey: ['board', 'inbox', 'activity'], queryFn: () => read(api.board.activity.$get({ query: {} })) }),
  activityList: (list: 'cleared' | 'saved') => queryOptions({ queryKey: ['board', 'inbox', 'activity', list], queryFn: () => read(api.board.activity.$get({ query: { list } })) }),
  inboxSettings: () => queryOptions({ queryKey: ['board', 'inbox', 'settings'], queryFn: () => read(api.board.inbox.settings.$get()) }),
  thread: (id: string) =>
    queryOptions({
      queryKey: ['board', 'thread', id],
      queryFn: () => readThread(id),
      placeholderData: () => {
        for (const [, listing] of queryClient.getQueriesData<{ readonly threads: readonly { readonly message: Thread['message'] }[] }>({ queryKey: ['board', 'threads'] })) {
          const listed = listing?.threads.find((each) => each.message.id === id)
          if (listed !== undefined) return { message: listed.message, replies: [], statuses: [] }
        }
        return undefined
      },
    }),
}
