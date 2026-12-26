import type { Subprocess } from 'bun'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runFolder, stopSignals } from './tests/run-folder.js'

// `bun run test` runs the suite. bun stops a test at 5 clock seconds, so on a busy computer it also stops one that did little work.
// Each file that held a stopped test runs once more, with two minutes for a test.

const secondLimit = 120_000

runFolder()
let running: Subprocess | undefined
// A stopped suite ends its tests first, so none of them writes into the folder while it is deleted.
for (const signal of stopSignals) process.once(signal, () => running?.kill('SIGKILL'))

// An agent's session hands git a hook that records what each commit cost. The commits of a test cost nothing, so its git runs without that hook.
const env = { ...process.env, GIT_CONFIG_COUNT: '0' }

type Ran = { readonly name: string; readonly file: string; readonly seconds: number; readonly isStopped: boolean; readonly isFailed: boolean }

const plain = (text: string) => text.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[name] ?? '')

/** Runs bun's tests, with their output as always, and reads how each one went from bun's own report. */
async function run(args: readonly string[]): Promise<{ readonly code: number; readonly tests: readonly Ran[] }> {
  const report = join(mkdtempSync(join(tmpdir(), 'suite-')), 'report.xml')
  running = Bun.spawn([process.execPath, 'test', '--reporter=junit', `--reporter-outfile=${report}`, ...args], { env, stdio: ['inherit', 'inherit', 'inherit'] })
  const code = await running.exited
  const text = (await Bun.file(report).exists()) ? await Bun.file(report).text() : ''
  const tests = text.split('<testcase ').slice(1).map((each) => {
    const valueOf = (name: string) => plain(new RegExp(`(?:^| )${name}="([^"]*)"`).exec(each)?.[1] ?? '')
    const body = each.split('</testcase>')[0] ?? ''
    return { name: valueOf('name'), file: valueOf('file'), seconds: Number(valueOf('time')), isStopped: body.includes('<failure type="TimeoutError"'), isFailed: body.includes('<failure') }
  })
  return { code, tests }
}

const first = await run(process.argv.slice(2))
const stopped = first.tests.filter(({ isStopped }) => isStopped)
if (stopped.length === 0) process.exit(first.code)

const files = [...new Set(stopped.map(({ file }) => file))]
console.log(`\nbun stopped ${stopped.length} at its limit. ${files.join(', ')} ${files.length === 1 ? 'runs' : 'run'} once more, with two minutes for a test.\n`)
const second = await run([`--timeout=${secondLimit}`, ...files.map((file) => `./${file}`)])

/** How much slower the other tests of a file ran the first time. A busy computer slows them all, and a test that waits for something slows alone. */
const slowdownOf = (file: string): number => {
  const others = first.tests.filter((each) => each.file === file && !each.isFailed)
  const sum = (tests: readonly Ran[]) => tests.filter((each) => others.some(({ name }) => each.file === file && each.name === name)).reduce((total, { seconds }) => total + seconds, 0)
  return others.length === 0 ? 1 : sum(others) / sum(second.tests)
}

const waited = stopped.filter(({ name, file, seconds }) => {
  const again = second.tests.find((each) => each.name === name && each.file === file)
  return again?.isFailed === false && again.seconds * slowdownOf(file) < seconds
})
for (const { name, file, seconds } of waited) console.log(`(fail) ${file}, "${name}": stopped after ${seconds.toFixed(1)} s, and passed the second time. The other tests of the file did not slow as much, so find what it waited for.`)

const isWrong = first.tests.some(({ isFailed, isStopped }) => isFailed && !isStopped)
process.exit(isWrong || waited.length > 0 ? 1 : second.code)
