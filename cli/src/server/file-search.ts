import { basename, dirname } from 'node:path'
import { stat } from 'node:fs/promises'
import { heldLines, type AskedPlaces, type FilePlaces, type Places } from '../shared/places.js'
import { FileIndex, mostFiles, type FoundFiles } from './file-index.js'

export type Listed = { readonly root: string; readonly files: readonly string[] }

const mostRead = 1_000_000

const page = 20

const mostLines = 20

const readAt = 100

const textOf = async (path: string): Promise<string> => {
  const bytes = Buffer.from(await Bun.file(path).arrayBuffer())
  return bytes.length > mostRead || bytes.subarray(0, 8000).includes(0) ? '' : bytes.toString()
}

const stampOf = (path: string) => stat(path).then((held) => (held.isFile() ? `${held.mtimeMs} ${held.size}` : undefined), () => undefined)

/** Reads the files that changed since the index did, some at a time, so a search in between waits for none. A file too large or not a text is held with no words, so it is read once. */
export async function readChanged(index: FileIndex, checkouts: readonly Listed[]): Promise<void> {
  const roots = new Set(checkouts.map(({ root }) => root))
  for (const root of index.roots()) if (!roots.has(root)) index.replace(root, [], [...index.stamps(root).keys()])
  for (const { root, files } of checkouts) {
    const known = index.stamps(root)
    const left = new Set(known.keys())
    for (let from = 0; from < files.length; from += readAt) {
      const changed = await Promise.all(
        files.slice(from, from + readAt).map(async (file) => {
          const path = `${root}/${file}`
          const stamp = await stampOf(path)
          if (stamp === undefined) return []
          left.delete(path)
          return known.get(path) === stamp ? [] : [{ path, stamp, text: await textOf(path).catch(() => '') }]
        }),
      )
      index.replace(root, changed.flat())
    }
    index.replace(root, [], [...left])
  }
  index.forgetWords()
}

/** One page of the files that hold a search, each with its lines as the file stands now. */
export async function filesHolding(index: FileIndex, asked: AskedPlaces, from: number, found: FoundFiles = index.find(asked)): Promise<Places<FilePlaces>> {
  const wanted = { ...asked, near: found.near }
  const roots = index.roots()
  const groups: FilePlaces[] = []
  let at = from
  while (at < found.paths.length && groups.length < page) {
    const paths = found.paths.slice(at, at + page - groups.length)
    at += paths.length
    const texts = await Promise.all(paths.map((path) => textOf(path).catch(() => '')))
    for (const [each, path] of paths.entries()) {
      const { lines } = heldLines(texts[each]!, wanted)
      if (lines.length === 0) continue
      const root = roots.find((root) => path.startsWith(`${root}/`)) ?? ''
      groups.push({ path, name: basename(path), folder: dirname(path.slice(dirname(root).length + 1)), lines: lines.slice(0, mostLines), more: Math.max(0, lines.length - mostLines) })
    }
  }
  return { groups, near: found.near, count: found.paths.length, next: at < found.paths.length ? String(at) : null }
}

export { mostFiles }
