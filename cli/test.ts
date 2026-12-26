import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// `bun run test` runs the suite. bun stops a test at 5 clock seconds, so on a busy computer it also stops one that did little work.
// Each file that held a stopped test runs once more, with two minutes for a test.

const secondLimit = 120_000

type Ran = { readonly name: string; readonly file: string; readonly seconds: number; readonly isStopped: boolean; readonly isFailed: boolean }

const plain = (text: string) => text.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[name] ?? '')

/** Runs bun's tests, with their output as always, and reads how each one went from bun's own report. */
async function run(args: readonly string[]): Promise<{ readonly code: number; readonly tests: readonly Ran[] }> {
  const folder = mkdtempSync(join(tmpdir(), 'suite-'))
  const report = join(folder, 'report.xml')
  try {
    const code = await Bun.spawn([process.execPath, 'test', '--reporter=junit', `--reporter-outfile=${report}`, ...args], { stdio: ['inherit', 'inherit', 'inherit'] }).exited
    const text = (await Bun.file(report).exists()) ? await Bun.file(report).text() : ''
    const tests = text.split('<testcase ').slice(1).map((each) => {
      const valueOf = (name: string) => plain(new RegExp(`(?:^| )${name}="([^"]*)"`).exec(each)?.[1] ?? '')
      const body = each.split('</testcase>')[0] ?? ''
      return { name: valueOf('name'), file: valueOf('file'), seconds: Number(valueOf('time')), isStopped: body.includes('<failure type="TimeoutError"'), isFailed: body.includes('<failure') }
    })
    return { code, tests }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

const first = await run(process.argv.slice(2))
const stopped = first.tests.filter(({ isStopped }) => isStopped)
if (stopped.length === 0) process.exit(first.code)

const files = [...new Set(stopped.map(({ file }) => file))]
console.log(`\nbun stopped ${stopped.length} at its limit. ${files.join(', ')} ${files.length === 1 ? 'runs' : 'run'} once more, with two minutes for a test.\n`)
const second = await run([`--timeout=${secondLimit}`, ...files.map((file) => `./${file}`)])
for (const { name, file, seconds } of stopped) {
  const again = second.tests.find((each) => each.name === name && each.file === file)
  if (again?.isFailed === false && again.seconds < seconds) console.log(`${file}, "${name}": stopped after ${seconds.toFixed(1)} s, then passed in ${again.seconds.toFixed(1)} s. Find what it waited for, unless the other tests ran as slowly the first time.`)
}
const isWrong = first.tests.some(({ isFailed, isStopped }) => isFailed && !isStopped)
process.exit(isWrong ? 1 : second.code)
