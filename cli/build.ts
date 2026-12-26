import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const root = import.meta.dir

const app = join(root, 'build/app')

const entry = join(root, 'build/main.ts')

/** The built program looks for a worker beside its own entry, and holds only one the build names. */
const worker = join(root, 'build/file-worker.ts')

const dist = join(root, 'dist')

const machines = (process.env['CMOD_MACHINES'] ?? 'darwin-arm64 darwin-x64 linux-arm64 linux-x64').split(' ').filter((machine) => machine !== '')

const assets = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: app }))

if (!assets.includes('index.html')) throw new Error(`${app} holds no index.html. Run vite build first.`)

const imports = assets.map((asset, index) => `import asset${index} from './app/${asset}' with { type: 'file' }`)

const entries = assets.map((asset, index) => `  [${JSON.stringify(asset.split('/').at(-1))}, Bun.file(asset${index})],`)

await Bun.write(entry, [...imports, "import { run } from '../src/serve.ts'", '', 'await run(new Map([', ...entries, ']))', ''].join('\n'))

await Bun.write(worker, "import '../src/server/file-worker.ts'\n")

await mkdir(dist, { recursive: true })

for (const machine of machines) {
  const built = Bun.spawnSync(['bun', 'build', '--compile', '--production', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig', `--target=bun-${machine}`, entry, worker, '--outfile', join(dist, `cmod-web-ui-${machine}`)], { cwd: root, stdout: 'inherit', stderr: 'inherit' })
  if (built.exitCode !== 0) throw new Error(`bun build --compile for ${machine} exited with ${built.exitCode}.`)
}
