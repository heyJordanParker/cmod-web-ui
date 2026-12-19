import { expect, test } from 'bun:test'
import { agentsOfShell, countsOf, type ShellRest, type ShellRow } from '../src/shared/agents.js'

const now = Date.parse('2026-12-19T12:00:00.000Z')

const row = (id: string, fields: Partial<ShellRow>): ShellRow => ({
  id,
  tool: 'claude',
  title: id,
  cwd: `/Users/jordan/Developer/${id}`,
  repo: 'github.com/heyJordanParker/cmod-web-ui',
  repoFolder: '',
  machine: 'Jordans-M2-MBP',
  holder: 'Jordans-M2-MBP',
  lastSaid: '',
  lastActivity: '2026-12-19T11:00:00.000Z',
  status: '',
  statusSince: '',
  background: false,
  state: 'inbox',
  stateSince: '2026-12-19T11:00:00.000Z',
  snoozedUntil: '',
  visitedAt: '',
  deleted: false,
  parent: '',
  instance: '',
  rule: { list: 'inbox' },
  pinned: '',
  restingChildren: 0,
  ...fields,
})

const rest: ShellRest = {
  here: 'mac',
  machines: [
    { id: 'mac', name: 'Jordans-M2-MBP', connected: true },
    { id: 'studio', name: 'Studio', connected: false },
  ],
  projectNames: { 'heyjordanparker/dent': 'Dent site' },
  projectOrder: ['heyjordanparker/dent'],
  pinOrder: [],
}

test('each top session lands on the shelf Herdr draws it on, and its counts follow Herdr', () => {
  const { agents, projects } = agentsOfShell(
    [
      row('pinned', { pinned: '2026-12-01T00:00:00.000Z', status: 'working', statusSince: '2026-12-19T11:50:00.000Z' }),
      row('asks', { status: 'waiting' }),
      row('tasks', { background: true }),
      row('old', { lastActivity: '2026-12-10T00:00:00.000Z' }),
      row('snoozed', { snoozedUntil: '2026-12-20T09:00:00.000Z' }),
      row('settled', { state: 'settled' }),
      row('deleted', { state: 'deleted', deleted: true }),
      row('background', { rule: { list: 'background' } }),
      row('child', { parent: 'pinned' }),
      row('away', { machine: 'Studio', holder: 'Studio' }),
      row('dent', { repo: 'git@github.com:heyJordanParker/dent.git' }),
      row('own', { parent: 'pinned', repo: 'github.com/heyJordanParker/dent' }),
      row('orphan', { parent: 'gone', repo: '' }),
    ],
    rest,
    now,
  )
  const shelfOf = Object.fromEntries(agents.map((agent) => [agent.id, agent.shelf]))
  expect(shelfOf).toEqual({ pinned: 'pinned', asks: 'active', tasks: 'active', old: 'active', snoozed: 'snoozed', settled: 'settled', deleted: 'deleted', background: null, child: null, away: 'active', dent: 'active', own: 'active', orphan: null })
  expect(Object.fromEntries(agents.map((agent) => [agent.id, agent.state]))).toMatchObject({ pinned: 'working', asks: 'blocked', tasks: 'tasks', old: 'idle', dent: 'done' })
  expect(agents.find((agent) => agent.id === 'away')).toMatchObject({ isRemote: true, isOffline: true })
  expect(countsOf(agents)).toEqual({ blocked: 1, done: 2, working: 1, tasks: 1, idle: 1 })
  expect(projects.map((project) => project.name)).toEqual(['Cmod Web UI', 'Dent site'])
})
