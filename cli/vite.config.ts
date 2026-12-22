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

const shapes = hashOf('src/{shared/{activity,board,schemas,statuses}.ts,server/routes/*.ts}')

const versionFile: Plugin = {
  name: 'cmod-web-ui:version',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
  },
}

export default defineConfig({
  root: 'src/app',
  plugins: [react(), tailwindcss(), versionFile],
  define: { __APP_VERSION__: JSON.stringify(version), __SHAPES__: JSON.stringify(shapes) },
  resolve: { alias: { '~': fileURLToPath(new URL('./src/app', import.meta.url)) } },
  build: {
    outDir: '../../build/app',
    emptyOutDir: true,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1200,
  },
  server: { port: 47301, proxy: { '/api': { target: 'http://127.0.0.1:47300', changeOrigin: false } } },
})
