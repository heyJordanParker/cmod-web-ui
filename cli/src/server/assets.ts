import { existsSync } from 'node:fs'
import { basename, join } from 'node:path'

const types: Readonly<Record<string, string>> = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
}

const typeOf = (name: string) => types[/\.[a-z0-9]+$/i.exec(name)?.[0] ?? ''] ?? 'application/octet-stream'

export type Assets = ReadonlyMap<string, Blob>

export async function diskAssets(folder: string): Promise<Assets> {
  const files = new Map<string, Blob>()
  if (!existsSync(folder)) return files
  for await (const path of new Bun.Glob('**/*').scan({ cwd: folder })) files.set(basename(path), Bun.file(join(folder, path)))
  return files
}

export function serveAssets(files: Assets): (path: string) => Response {
  const shell = files.get('index.html')
  return (path) => {
    const name = basename(path)
    const file = files.get(name)
    if (file !== undefined && name !== 'index.html') return new Response(file, { headers: { 'content-type': typeOf(name), 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' } })
    if (/\.[a-z0-9]+$/i.test(name)) return new Response('Not found', { status: 404 })
    if (shell === undefined) return new Response('cmod-web-ui has no built app. Run bun run build:app in cli/.', { status: 503 })
    return new Response(shell, { headers: { 'content-type': typeOf('index.html'), 'cache-control': 'no-cache' } })
  }
}
