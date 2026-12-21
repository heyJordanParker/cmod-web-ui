import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const version = String(Date.now())

const versionFile: Plugin = {
  name: 'cmod-web-ui:version',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) })
  },
}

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
  },
  server: { port: 47301, proxy: { '/api': { target: 'http://127.0.0.1:47300', changeOrigin: false } } },
})
