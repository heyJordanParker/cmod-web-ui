import { expect, mock, test } from 'bun:test'

const silent = { mod: 'cmod', device: { id: 'studio-id', name: 'Jordans-Mac-Studio' }, sessions: () => new Promise(() => {}), onChange: () => ({ remove: () => {} }) }

const answering = { mod: 'cmod', device: { id: 'nbg-id', name: 'dev-nbg-1' }, sessions: async () => [], onChange: () => ({ remove: () => {} }) }

const never = () => new Promise(() => {})

void mock.module('../src/server/cmod.js', () => ({
  cmodStore: '/tmp/cmod-web-ui-test',
  cmodProgram: '/tmp/cmod-web-ui-test/cmod',
  person: 'person',
  here: async () => ({ id: 'mac-id', name: 'mac' }),
  providerMods: async () => [],
  runCmod: never,
  NotProvided: class extends Error {},
  CommandFailed: class extends Error {},
  call: () => new Promise(() => {}),
  callHere: () => new Promise(() => {}),
  connection: () => new Promise(() => {}),
  providerHere: () => new Promise(() => {}),
  hereId: async () => 'mac-id',
  providersOf: async () => [silent, answering],
}))

const { followDevices, unreachedDevices } = await import('../src/server/devices.js')
const { workWithin } = await import('../src/server/routes/projects.js')

const task = (id: string, state: string) => ({ id, channel: 'dent', text: id, labels: {}, task: { state }, createdAt: '2026-12-17T20:00:00.000Z' })

test('a machine that never answers is named, and the machines that answer are not held by it', async () => {
  void followDevices(() => {})
  await new Promise((settled) => setImmediate(settled))
  expect(unreachedDevices()).toEqual(['Jordans-Mac-Studio'])
})

test('the Board read that never answers draws the last answer within the wait, naming the silent machine', async () => {
  const answered = Promise.resolve([{ tasks: [task('open', 'ready'), task('done', 'completed')], cursor: null }, { threads: [], older: null }] as never)
  expect(await workWithin('heyjordanparker/dent', answered, 50)).toMatchObject({ tasks: [{ id: 'open' }], isLate: false })
  const started = performance.now()
  const late = await workWithin('heyjordanparker/dent', new Promise(() => {}), 50)
  expect(performance.now() - started).toBeLessThan(200)
  expect(late).toMatchObject({ tasks: [{ id: 'open' }], unreached: ['Jordans-Mac-Studio'], isLate: true })
})
