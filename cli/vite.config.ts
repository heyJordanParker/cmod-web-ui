import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'src/app',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../../build/app',
    emptyOutDir: true,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1200,
  },
  server: { port: 47301, proxy: { '/api': { target: 'http://127.0.0.1:47300', changeOrigin: false } } },
})
