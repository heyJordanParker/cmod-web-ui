import { afterAll } from 'bun:test'
import { runFolder, stopSignals } from './run-folder.js'

// `bun test` ends without an exit event, so its folder goes after the last test.
afterAll(runFolder())
for (const signal of stopSignals) process.once(signal, () => process.exit(130))
