import { expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const cli = join(import.meta.dir, '..')

const emptyFolder = () => mkdtempSync(join(tmpdir(), 'temporary-'))

/** Runs two test files that each make a folder, with `temporary` as the computer's temporary folder, and gives what is left there. The first also does `body`. */
async function leftBy(command: readonly string[], temporary: string, body = '') {
  const folder = emptyFolder()
  const files = [body, ''].map((each, index) => {
    const file = join(folder, `${index}.test.ts`)
    writeFileSync(file, `import { test } from 'bun:test'\nimport { mkdtempSync, writeFileSync } from 'node:fs'\nimport { tmpdir } from 'node:os'\ntest('makes a folder', async () => { mkdtempSync(tmpdir() + '/made-'); ${each} })\n`)
    return file
  })
  await Bun.spawn([process.execPath, ...command, ...files], { cwd: cli, env: { ...process.env, TMPDIR: temporary }, stdio: ['ignore', 'ignore', 'ignore'] }).exited
  return readdirSync(temporary)
}

const forever = 'await new Promise(() => {})'

test('test files run alone leave nothing in the temporary folder', async () => {
  expect(await leftBy(['test'], emptyFolder())).toEqual([])
})

test('the suite leaves nothing in the temporary folder', async () => {
  expect(await leftBy(['test.ts'], emptyFolder())).toEqual([])
})

test('a run stopped halfway leaves nothing in the temporary folder', async () => {
  expect(await leftBy(['test'], emptyFolder(), `process.kill(process.pid, 'SIGTERM'); ${forever}`)).toEqual([])
})

test('the suite stopped halfway ends its tests and leaves nothing in the temporary folder', async () => {
  const pid = join(emptyFolder(), 'pid')
  const left = await leftBy(['test.ts'], emptyFolder(), `writeFileSync('${pid}', String(process.pid)); process.kill(process.ppid, 'SIGTERM'); ${forever}`)
  const state = Bun.spawnSync(['ps', '-o', 'stat=', '-p', readFileSync(pid, 'utf8')]).stdout.toString().trim()
  expect({ left, isRunning: state !== '' && !state.startsWith('Z') }).toEqual({ left: [], isRunning: false })
})

test('the next run deletes the folder of a run that was killed', async () => {
  const temporary = emptyFolder()
  expect(await leftBy(['test'], temporary, `process.kill(process.pid, 'SIGKILL')`)).toHaveLength(1)
  expect(await leftBy(['test'], temporary)).toEqual([])
})
