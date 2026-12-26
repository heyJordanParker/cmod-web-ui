import { near } from './near.js'

export type FoundFile = { readonly path: string; readonly name: string; readonly folder: string }

const mostFiles = 5

/** A file of a checkout, with its lowercase forms, because every typed letter goes over all of them. */
export type NamedFile = { readonly root: string; readonly inside: string; readonly name: string; readonly place: string }

export const namedFile = (root: string, inside: string): NamedFile => ({ root, inside, name: inside.slice(inside.lastIndexOf('/') + 1).toLowerCase(), place: `${root.slice(root.lastIndexOf('/') + 1)}/${inside}`.toLowerCase() })

/** The files whose name holds what was typed. A path counts once a part of it is typed too. A typo counts only when no file has the words. */
export function filesNamed(files: readonly NamedFile[], query: string, most = mostFiles): FoundFile[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter((word) => word !== '')
  if (words.length === 0) return []
  const [first = ''] = words
  const scoreOf = ({ name, place }: NamedFile) => {
    if (!words.every((word) => place.includes(word))) return undefined
    if (words.length === 1 && (name === first || name.slice(0, name.indexOf('.')) === first)) return 0
    if (name.startsWith(first)) return 1
    if (words.some((word) => name.includes(word))) return 2
    return query.includes('/') ? 3 : undefined
  }
  const found: { readonly file: NamedFile; readonly score: number }[] = []
  for (const file of files) {
    const score = scoreOf(file)
    if (score !== undefined) found.push({ file, score })
  }
  if (found.length === 0 && words.length === 1 && !first.includes('/')) found.push(...near(files, ({ name }) => name, first).map((file) => ({ file, score: 4 })))
  return found
    .sort((a, b) => a.score - b.score || a.file.inside.length - b.file.inside.length)
    .slice(0, most)
    .map(({ file: { root, inside } }) => {
      const at = inside.lastIndexOf('/')
      return { path: `${root}/${inside}`, name: inside.slice(at + 1), folder: `${root.slice(root.lastIndexOf('/') + 1)}${at === -1 ? '' : `/${inside.slice(0, at)}`}` }
    })
}
