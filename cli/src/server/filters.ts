import { filtersSchema, type Filter } from '../shared/board.js'
import { NotProvided } from './cmod.js'

const seeded: readonly Filter[] = [
  {
    id: 'needs-you',
    name: 'Needs you',
    rules: [
      { channels: ['inbox:items'], labels: ['status=open', 'kind=proposal|options|question'] },
      { channels: [], labels: ['task.blocked=jordan'] },
    ],
  },
  { id: 'inbox', name: 'Inbox', rules: [{ channels: ['inbox:items'], labels: ['status=open|delivered|unfollowed', '!removed', '!snoozed'] }] },
  { id: 'goals', name: 'Goals', rules: [{ channels: [], labels: ['status=on-track|at-risk|done'] }] },
]

function file() {
  const folder = process.env['CMOD_DATA']
  if (folder === undefined) throw new NotProvided('Saved filters live in the data folder cmod gives the service, and CMOD_DATA is not set.')
  return Bun.file(`${folder}/filters.json`)
}

export async function savedFilters(): Promise<Filter[]> {
  const saved = file()
  return (await saved.exists()) ? filtersSchema.parse(await saved.json()) : [...seeded]
}

export async function saveFilters(filters: readonly Filter[]): Promise<void> {
  await Bun.write(file(), `${JSON.stringify(filters, null, 2)}\n`)
}
