/**
 * Records one answer of each kind a page keeps, from the running app, into `tests/kept-answers.ts`.
 * Run it with `bun record-kept.ts` when `keptVersion` is raised.
 */
import { writeFileSync } from 'node:fs'

const app = `http://127.0.0.1:${process.env['CMOD_WEB_UI_PORT'] ?? 47380}/api`

const ask = async (path: string): Promise<any> => {
  const response = await fetch(`${app}/${path}`)
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json()
}

const listOf = async (path: string) => (await ask(path)).list

/** How many different values of one place are recorded, so a list of names does not grow the record. */
const mostKinds = 4

const seen = new Map<string, Set<string>>()

const isNew = (place: string, kind: string): boolean => {
  const kinds = seen.get(place) ?? new Set()
  seen.set(place, kinds)
  if (kinds.has(kind) || kinds.size >= mostKinds) return false
  kinds.add(kind)
  return true
}

/** A word such as a state stays, because a type names it. Everything a person wrote goes. */
const wordOf = (text: string) => (/^[a-z][a-z-]{0,20}$/.test(text) ? text : '…')

const keyOf = (key: string) => (/^\w[\w-]*$/.test(key) ? key : 'key')

/** Says whether a value holds a shape not recorded yet, and gives it without its texts. */
function kept(value: unknown, place: string): { readonly value: unknown; readonly isNew: boolean } {
  if (typeof value === 'string') return { value: wordOf(value), isNew: isNew(place, wordOf(value)) }
  if (Array.isArray(value)) {
    const each = value.map((item) => kept(item, `${place}[]`)).filter((item) => item.isNew)
    return { value: each.map((item) => item.value), isNew: isNew(place, value.length === 0 ? 'empty' : 'list') || each.length > 0 }
  }
  if (typeof value === 'object' && value !== null) {
    const fields = Object.entries(value).map(([key, field]) => [keyOf(key), kept(field, `${place}.${keyOf(key)}`)] as const)
    const isNewShape = isNew(place, fields.map(([key]) => key).sort().join())
    return { value: Object.fromEntries(fields.map(([key, field]) => [key, field.value])), isNew: isNewShape || fields.some(([, field]) => field.isNew) }
  }
  return { value, isNew: isNew(place, value === null ? 'null' : typeof value) }
}

const threads = await listOf('board/threads')
const [latest, sessions, project] = [threads.threads.toSorted((a: any, b: any) => b.message.createdAt.localeCompare(a.message.createdAt)).slice(0, 150), await listOf('sessions'), process.argv[2] ?? 'heyJordanParker/cmod-web-ui']

const each = async (items: readonly any[], read: (item: any) => Promise<any>) => {
  const answers = []
  for (const item of items) answers.push(await read(item))
  return answers
}

const answers: Record<string, readonly unknown[]> = {
  meta: [await ask('meta')],
  sessions: [sessions],
  agents: [await listOf('agents')],
  channels: [await ask('board/channels')],
  threads: [threads],
  thread: await each(latest, async ({ message }) => (await ask(`board/threads/${message.id}`)).thread),
  post: Object.values(await ask(`board/posts?${latest.slice(0, 50).map(({ message }: any) => `id=${message.id}`).join('&')}`)),
  readMarks: [await listOf('board/inbox')],
  activity: [await listOf('board/activity')],
  activityList: await each(['all', 'saved', 'snoozed', 'done'], (list) => listOf(`board/activity?list=${list}`)),
  inboxSettings: [await ask('board/inbox/settings')],
  sidebar: [await ask('board/sidebar')],
  projectSections: [await ask('agents/sections')],
  project: [await ask(`projects/${project}`)],
  projectAgents: [await ask(`projects/${project}/agents`)],
  projectTokens: [await ask(`projects/${project}/tokens`)],
  projectCommits: [await ask(`projects/${project}/commits`)],
  projectWork: [await ask(`projects/${project}/work`)],
  projectFinished: [await ask(`projects/${project}/finished`)],
  messages: await each(sessions.slice(0, 8), ({ id }) => ask(`sessions/${id}/messages?last=60`)),
  usage: [await ask('usage')],
  usageTable: [await ask('usage/table?period=week&by=model&units=cost')],
  machines: [await ask('machines')],
  roles: [await ask('roles')],
  log: [await ask('log')],
  skills: [await ask('skills')],
  instructions: [await ask('instructions/agents'), await ask('instructions/skills')],
}

const recorded = Object.fromEntries(Object.entries(answers).map(([name, all]) => [name, all.map((answer) => kept(answer, name)).filter((answer) => answer.isNew).map((answer) => answer.value)]))

writeFileSync(new URL('tests/kept-answers.ts', import.meta.url), `/** Recorded by \`bun record-kept.ts\`. Never edited by hand. */\nexport const keptAnswers = ${JSON.stringify(recorded)} as const\n`)
console.log(Object.entries(recorded).map(([name, all]) => `${name} ${all.length}`).join(', '))
