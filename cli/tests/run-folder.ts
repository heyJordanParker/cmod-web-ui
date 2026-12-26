import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

const prefix = 'cmod-web-ui-test-'

export const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const

const remove = (folder: string) => rmSync(folder, { recursive: true, force: true })

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ESRCH'
  }
}

/** Gives this test run one temporary folder of its own, unless the run that started it has one, and returns what deletes it. A run that was killed leaves its folder, and the next run deletes that. */
export function runFolder(): () => void {
  const base = tmpdir()
  if (basename(base).startsWith(prefix)) return () => undefined
  for (const name of readdirSync(base)) {
    if (name.startsWith(prefix) && !isRunning(Number.parseInt(name.slice(prefix.length), 10))) remove(join(base, name))
  }
  const folder = mkdtempSync(join(base, `${prefix}${process.pid}-`))
  process.env['TMPDIR'] = folder
  process.on('exit', () => remove(folder))
  return () => remove(folder)
}
