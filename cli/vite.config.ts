import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const hashOf = (files: string) => {
  const hash = createHash('sha256')
  for (const file of globSync(files, { cwd: import.meta.dirname }).filter((each) => extname(each) !== '').sort()) hash.update(file).update(readFileSync(join(import.meta.dirname, file)))
  return hash.digest('hex').slice(0, 16)
}

const version = hashOf('{src/**/*,package.json}')

const versionFile: Plugin = {
  name: 'cmod-web-ui:version',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
  },
}

type Modules = { readonly getModuleInfo: (id: string) => { readonly isEntry: boolean; readonly importers: readonly string[] } | null }

/** Whether the page loads this module as it opens, and not first when a post needs it. */
const loadsAtOnce = (id: string, modules: Modules, seen = new Set<string>()): boolean => {
  if (seen.has(id)) return false
  seen.add(id)
  const module = modules.getModuleInfo(id)
  return module !== null && (module.isEntry || module.importers.some((importer) => loadsAtOnce(importer, modules, seen)))
}

/** Whether a file that loads later is built on this module. */
const isBuiltOnLater = (id: string, modules: Modules, seen = new Set<string>()): boolean => {
  if (seen.has(id)) return false
  seen.add(id)
  return modules.getModuleInfo(id)?.importers.some((importer) => !loadsAtOnce(importer, modules) || isBuiltOnLater(importer, modules, seen)) ?? false
}

/** What the page opens with and later files are built on is a file of its own, so a change of the app renames no file that an open page loads later. */
const shared = { name: (id: string, modules: Modules) => (/node_modules|\0/.test(id) && loadsAtOnce(id, modules) && isBuiltOnLater(id, modules) ? 'shared' : null) }

export default defineConfig({
  root: 'src/app',
  plugins: [react(), tailwindcss(), versionFile],
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: { alias: { '~': fileURLToPath(new URL('./src/app', import.meta.url)) } },
  build: {
    outDir: '../../build/app',
    emptyOutDir: true,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1200,
    rolldownOptions: { output: { codeSplitting: { groups: [shared] } } },
  },
  server: { port: 47301, proxy: { '/api': { target: 'http://127.0.0.1:47300', changeOrigin: false } } },
})
