import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { keepLateFiles, serveAssets, type Assets } from '../src/server/assets.js'

const day = 24 * 3_600_000
let folder = ''

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'late-files-'))
})

afterEach(() => rm(folder, { recursive: true }))

const version = (name: string): Assets => new Map([['index.html', new Blob(['page'])], ['index-a.js', new Blob(['app'])], [name, new Blob([`draws ${name}`])]])

test('a newer server still has the flowchart file of an older page', async () => {
  await keepLateFiles(version('flow-1.js'), folder)
  await keepLateFiles(version('flow-2.js'), folder)
  const serve = serveAssets(version('flow-2.js'), folder)
  expect(await serve('/assets/flow-1.js').text()).toBe('draws flow-1.js')
  expect(serve('/assets/flow-0.js').status).toBe(404)
})

test('a file no version had for a week is gone, and one the server has stays', async () => {
  const start = Date.now()
  await keepLateFiles(version('flow-1.js'), folder, start)
  await keepLateFiles(version('flow-2.js'), folder, start + 5 * day)
  await keepLateFiles(version('flow-2.js'), folder, start + 10 * day)
  expect(await readdir(folder)).toEqual(['flow-2.js'])
})
