/** Releases the committed version from a copy of its own, because `cmod watch` builds this checkout at each change. */
import { $ } from 'bun'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const checkout = join(import.meta.dir, '..')
const github = (await $`git -C ${checkout} remote get-url --push origin`.text()).trim()
const folder = await mkdtemp(join(tmpdir(), 'cmod-web-ui-release-'))
const copy = join(folder, 'cmod-web-ui')
try {
  await $`git clone --quiet ${checkout} ${copy}`
  await $`git remote set-url origin ${github}`.cwd(copy)
  await $`bun install --frozen-lockfile`.cwd(copy)
  await $`bun install --frozen-lockfile && bun run build:app && bun run check:typing`.cwd(join(copy, 'cli'))
  await $`cmod publish ${process.argv.slice(2)}`.cwd(copy)
} finally {
  await rm(folder, { recursive: true, force: true })
}
await $`git -C ${checkout} pull --quiet --ff-only`
