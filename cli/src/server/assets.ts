import { existsSync } from 'node:fs'
import { mkdir, readdir, stat, unlink, utimes } from 'node:fs/promises'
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

const day = 24 * 3_600_000

/** How long an old version's files are kept after the last start that had them. */
const keptFor = 7 * day

/** The files a page loads later. Its main file and its styles it has already. */
const isLate = (name: string) => name.endsWith('.js') && !name.startsWith('index-')

/** Keeps this version's late files for the pages that stay open when a newer version runs, and drops what no version of the last week had. */
export async function keepLateFiles(files: Assets, folder: string, now = Date.now()): Promise<void> {
  await mkdir(folder, { recursive: true })
  const kept = new Set(await readdir(folder))
  for (const [name, file] of files) {
    if (!isLate(name)) continue
    if (kept.has(name)) await utimes(join(folder, name), now / 1000, now / 1000)
    else await Bun.write(join(folder, name), file)
  }
  for (const name of kept) if (!files.has(name) && now - (await stat(join(folder, name))).mtimeMs > keptFor) await unlink(join(folder, name))
}

export function serveAssets(files: Assets, keptFolder?: string): (path: string) => Response {
  const shell = files.get('index.html')
  return (path) => {
    const name = basename(path)
    const older = keptFolder !== undefined && path.startsWith('/assets/') && !files.has(name) ? join(keptFolder, name) : undefined
    const file = files.get(name) ?? (older !== undefined && existsSync(older) ? Bun.file(older) : undefined)
    if (file !== undefined && name !== 'index.html') return new Response(file, { headers: { 'content-type': typeOf(name), 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' } })
    if (/\.[a-z0-9]+$/i.test(name)) return new Response('Not found', { status: 404 })
    if (shell === undefined) return new Response('cmod-web-ui has no built app. Run bun run build:app in cli/.', { status: 503 })
    return new Response(shell, { headers: { 'content-type': typeOf('index.html'), 'cache-control': 'no-cache' } })
  }
}
