import { referencesOf } from '../../shared/mentions.js'
import { infiniteQueryOptions, QueryClient, queryOptions } from '@tanstack/react-query'
import type { InferResponseType } from 'hono/client'
import { threadList, threadsList } from '../../shared/changes.js'
import type { AskedThread } from '../../shared/files.js'
import type { BoardThread } from '../../shared/board.js'
import type { PictureSize } from '../../shared/pictures.js'
import type { AskedPlaces } from '../../shared/places.js'
import { api, read, Unanswered } from './api.js'
import { heldOptions, keepBeside, wholeList } from './lists.js'
import { numbered, numberOf, shared } from './number.js'
import { postIn, readPost } from './posts.js'
import type { Range } from '../../shared/telemetry.js'

/** A read the server did not answer is asked again until it does, so no screen draws that as an error. The notice of a lost connection says it once. */
export const untilAnswered = (_failed: number, error: Error): boolean => error instanceof Unanswered

export const queryClient = new QueryClient({ defaultOptions: { queries: { structuralSharing: shared, staleTime: 5_000, gcTime: 24 * 3_600_000, refetchOnWindowFocus: true, retry: (failed, error) => untilAnswered(failed, error) || failed < 1, retryDelay: (failed, error) => (error instanceof Unanswered && failed < 20 ? 500 : error instanceof Unanswered ? 2000 : 1000) } } })

type Whole<Ask extends (...args: any[]) => unknown> = InferResponseType<Ask, 200> extends { readonly list: infer List } ? List : never

const readThreads = (channels: readonly string[], labels: readonly string[]): Promise<Whole<typeof api.board.threads.$get>> => wholeList(threadsList(channels, labels), () => read(api.board.threads.$get({ query: { ...(channels.length === 0 ? {} : { channel: [...channels] }), ...(labels.length === 0 ? {} : { label: [...labels] }) } })))()

type Threads = Awaited<ReturnType<typeof readThreads>>

const readThread = (id: string): Promise<BoardThread> =>
  wholeList(threadList(id), async () => {
    const { at, number, thread, linked } = await read(api.board.threads[':id'].$get({ param: { id } }))
    keepBeside(linked, thread.sizes)
    return { at, number, list: thread }
  })()

export const pictureSize = (href: string): PictureSize | undefined => queryClient.getQueryData(['picture', href])

/** How tall an artifact's page was last, so it holds its place before it loads again. */
export const pageHeight = (id: string): number | undefined => queryClient.getQueryData(['page height', id])

export const keepPageHeight = (id: string, height: number): void => void queryClient.setQueryData(['page height', id], height)

type Thread = Awaited<ReturnType<typeof readThread>>

/** A thread as a list already on this machine shows it. */
export const listedOf = (id: string): Threads['threads'][number] | undefined =>
  queryClient.getQueriesData<Threads>({ queryKey: ['board', 'threads'] }).flatMap(([, listing]) => listing?.threads.find((each) => each.message.id === id) ?? [])[0]

const threadListed = (id: string) => {
  const listed = listedOf(id)
  return listed === undefined ? undefined : { message: listed.message, replies: [] }
}

const placesQuery = ({ text, isCase, isWord, within, without }: AskedPlaces, from: string | null) => ({ text, within, without, ...(isCase ? { isCase: '1' as const } : {}), ...(isWord ? { isWord: '1' as const } : {}), ...(from === null ? {} : { from }) })

/** Waits until a person stops typing for a moment, as VS Code does, so the letters on the way to a word are not searched. */
const typingEnds = (signal: AbortSignal) => new Promise<void>((resolve) => setTimeout(resolve, 100)).then(() => signal.throwIfAborted())

const placesOptions = { initialPageParam: null as string | null, getNextPageParam: ({ next }: { readonly next: string | null }) => next, staleTime: 10_000, gcTime: 60_000 }

export const prefetchThreads = () => queryClient.prefetchQuery(queries.threads([], []))

export const queries = {
  filePlaces: (asked: AskedPlaces) => infiniteQueryOptions({ queryKey: ['search', 'places', 'files', asked], queryFn: async ({ pageParam, signal }) => (await typingEnds(signal), read(api.search.places.files.$get({ query: placesQuery(asked, pageParam) }, { init: { signal } }))), ...placesOptions }),
  postPlaces: (asked: AskedPlaces) => infiniteQueryOptions({ queryKey: ['search', 'places', 'posts', asked], queryFn: async ({ pageParam, signal }) => (await typingEnds(signal), read(api.search.places.posts.$get({ query: placesQuery(asked, pageParam) }, { init: { signal } }))), ...placesOptions }),
  postsWith: (text: string) => queryOptions({ queryKey: ['search', 'posts', text], queryFn: () => read(api.search.posts.$get({ query: { text } })), staleTime: 30_000, gcTime: 60_000 }),
  filesWith: (text: string) => queryOptions({ queryKey: ['search', 'files', text], queryFn: () => read(api.search.files.$get({ query: { text } })), staleTime: 30_000, gcTime: 60_000 }),
  linesHolding: (text: string, thread: readonly string[], near: readonly string[]) => queryOptions({ queryKey: ['search', 'lines', text, thread, near], queryFn: () => read(api.search.lines.$get({ query: { text, thread: [...thread], near: [...near] } })), staleTime: 30_000, gcTime: 60_000 }),
  conversationsWith: (text: string) => queryOptions({ queryKey: ['search', 'conversations', text], queryFn: () => read(api.search.conversations.$get({ query: { text } })), staleTime: 30_000, gcTime: 60_000 }),
  picks: () => queryOptions({ queryKey: ['picks'], queryFn: () => read(api.picks.$get()) }),
  meta: () => queryOptions({ queryKey: ['meta'], queryFn: () => read(api.meta.$get()) }),
  sessions: () => queryOptions({ queryKey: ['sessions'], queryFn: (): Promise<Whole<typeof api.sessions.$get>> => wholeList('sessions', () => read(api.sessions.$get()))(), ...heldOptions('sessions') }),
  agents: () => queryOptions({ queryKey: ['sessions', 'agents'], queryFn: (): Promise<Whole<typeof api.agents.$get>> => wholeList('agents', () => read(api.agents.$get()))(), ...heldOptions('agents') }),
  projectSections: () => queryOptions({ queryKey: ['sidebar', 'projects'], queryFn: () => read(api.agents.sections.$get()) }),
  session: (id: string) => queryOptions({ queryKey: ['session', id], queryFn: () => read(api.sessions[':id'].$get({ param: { id } })) }),
  messages: (id: string, last: number, holding?: string) => queryOptions({ queryKey: ['messages', id, last, ...(holding === undefined ? [] : [holding])], queryFn: () => read(api.sessions[':id'].messages.$get({ param: { id }, query: { last: String(last), ...(holding === undefined ? {} : { holding }) } })) }),
  refused: (id: string) => queryOptions({ queryKey: ['mail', id], queryFn: () => read(api.sessions[':id'].refused.$get({ param: { id } })) }),
  options: (name: string) => queryOptions({ queryKey: ['options', name], queryFn: () => read(api.mods[':name'].options.$get({ param: { name: name as never } })) }),
  file: (path: string, from: string | undefined) => queryOptions({ queryKey: ['file', path, from ?? ''], queryFn: () => read(api.files.$get({ query: { path, from } })), retry: untilAnswered }),
  tree: (on: string, root: string) => queryOptions({ queryKey: ['file', 'tree', on, root], queryFn: () => read(api.files.tree.$get({ query: { on, root } })), staleTime: 0 }),
  changes: (on: string, root: string, inside: string, thread: AskedThread | undefined) => queryOptions({ queryKey: ['file', 'changes', on, root, inside, thread?.id ?? ''], queryFn: () => read(api.files.changes.$get({ query: { on, root, inside, thread: thread?.id, since: thread?.since } })), staleTime: 0 }),
  diff: (on: string, root: string, what: string, thread: AskedThread | undefined, isEverySpace: boolean) => queryOptions({ queryKey: ['file', 'diff', on, root, what, what === 'thread' ? (thread?.id ?? '') : '', isEverySpace], queryFn: () => read(api.files.diff.$get({ query: { on, root, what, thread: thread?.id, since: thread?.since, space: isEverySpace ? 'all' : undefined } })), staleTime: 0 }),
  versions: (id: string) => queryOptions({ queryKey: ['board', 'versions', id], queryFn: () => read(api.board.messages[':id'].versions.$get({ param: { id } })), staleTime: 0, retry: untilAnswered }),
  looks: () => queryOptions({ queryKey: ['looks'], queryFn: () => read(api.instructions.agents.$get()), staleTime: 60_000 }),
  skills: () => queryOptions({ queryKey: ['skills'], queryFn: () => read(api.skills.$get()) }),
  agentsAt: (machine: string, folder: string) => queryOptions({ queryKey: ['skills', 'agents', machine, folder], queryFn: () => read(api.skills.agents.$get({ query: { machine, folder } })), enabled: folder !== '' }),
  roles: () => queryOptions({ queryKey: ['looks', 'roles'], queryFn: () => read(api.roles.$get()) }),
  instructions: () => queryOptions({ queryKey: ['instructions', 'skills'], queryFn: () => read(api.instructions.skills.$get()) }),
  instruction: (kind: 'agents' | 'skills', name: string, project: string | undefined) => queryOptions({ queryKey: ['instructions', kind, name, project ?? ''], queryFn: () => read(api.instructions[':kind'][':name'].$get({ param: { kind, name }, query: { project } })), staleTime: 0 }),
  machines: () => queryOptions({ queryKey: ['machines'], queryFn: () => read(api.machines.$get()) }),
  telemetry: () => queryOptions({ queryKey: ['machines', 'telemetry'], queryFn: () => read(api.machines.telemetry.$get()), refetchInterval: 15_000, retry: false }),
  history: (machine: string, range: Range) => queryOptions({ queryKey: ['machines', 'history', machine, range], queryFn: () => read(api.machines[':machine'].history.$get({ param: { machine }, query: { range } })), refetchInterval: range === '1h' ? 15_000 : 300_000 }),
  candidates: () => queryOptions({ queryKey: ['machines', 'candidates'], queryFn: () => read(api.machines.candidates.$get()) }),
  usage: () => queryOptions({ queryKey: ['usage'], queryFn: () => read(api.usage.$get()) }),
  usageTable: (query: { readonly period: 'quarter' | 'month' | 'week' | 'yesterday' | 'today'; readonly by: 'account' | 'model' | 'agent' | 'project' | 'worktree' | 'time'; readonly units: 'cost' | 'tokens'; readonly project?: string | undefined }) =>
    queryOptions({ queryKey: ['usage', 'table', query], queryFn: () => read(api.usage.table.$get({ query })) }),
  /** Under a name of its own, because it is 180 KB and each news of the pool reads what starts with `usage` again. */
  requests: () => queryOptions({ queryKey: ['requests'], queryFn: () => read(api.usage.history.$get()), staleTime: 60_000 }),
  log: () => queryOptions({ queryKey: ['log'], queryFn: () => read(api.log.$get()) }),
  titles: () => queryOptions({ queryKey: ['titles'], queryFn: () => read(api.board.titles.$get()), staleTime: 60_000 }),
  names: () => queryOptions({ queryKey: ['names'], queryFn: () => read(api.board.names.$get()), staleTime: 60_000 }),
  artifact: (id: string) => queryOptions({ queryKey: ['artifact', id], queryFn: () => read(api.board.artifacts[':id'].$get({ param: { id }, query: {} })), retry: untilAnswered }),
  artifactVersion: (id: string, version: number) => queryOptions({ queryKey: ['artifact', id, 'version', version], queryFn: () => read(api.board.artifacts[':id'].$get({ param: { id }, query: { version: String(version) } })), retry: untilAnswered }),
  artifactAnswers: (id: string) => queryOptions({ queryKey: ['artifact', id, 'answers'], queryFn: () => read(api.board.artifacts[':id'].answers.$get({ param: { id } })), retry: untilAnswered }),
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
  projectFinished: (owner: string, name: string) => queryOptions({ queryKey: ['board', 'project', owner, name, 'finished'], queryFn: () => read(api.projects[':owner'][':name'].finished.$get({ param: { owner, name } })) }),
  readMarks: () => queryOptions({ queryKey: ['board', 'inbox'], queryFn: (): Promise<Whole<typeof api.board.inbox.$get>> => wholeList('marks', () => read(api.board.inbox.$get()))(), ...heldOptions('marks') }),
  activity: () => queryOptions({ queryKey: ['board', 'inbox', 'activity'], queryFn: (): Promise<Whole<typeof api.board.activity.$get>> => wholeList('activity', () => read(api.board.activity.$get({ query: {} })))(), ...heldOptions('activity') }),
  activityList: (list: 'all' | 'saved' | 'snoozed' | 'done') => queryOptions({ queryKey: ['board', 'inbox', 'activity', list], queryFn: async (): Promise<Whole<typeof api.board.activity.$get>> => {
    const answer = await read(api.board.activity.$get({ query: { list } }))
    return numbered(answer.list, numberOf(answer))
  }, placeholderData: () => (list === 'all' ? queryClient.getQueryData<Whole<typeof api.board.activity.$get>>(['board', 'inbox', 'activity']) : undefined) }),
  inboxSettings: () => queryOptions({ queryKey: ['board', 'settings'], queryFn: () => read(api.board.inbox.settings.$get()) }),
  /** One post, from its thread or its channel's list when this page holds it. It is read again only when a post was edited. */
  post: (id: string) => queryOptions({ queryKey: ['post', id], queryFn: () => readPost(id), initialData: () => postIn(queryClient.getQueryData<Thread>(['board', 'thread', id.split('-')[0] ?? id]), id) ?? postIn(threadListed(id), id), staleTime: Infinity }),
  thread: (id: string) =>
    queryOptions({
      queryKey: ['board', 'thread', id],
      queryFn: () => readThread(id),
      ...heldOptions(threadList(id)),
      placeholderData: () => {
        const listed = listedOf(id)
        return listed === undefined ? undefined : { message: listed.message, replies: [], unread: [], statuses: [] }
      },
    }),
}

/** The tags of a text as the Board will name them, from the directory the message box reads. */
export const referencesNow = (text: string) => referencesOf(text, queryClient.getQueryData(queries.names().queryKey) ?? [])
