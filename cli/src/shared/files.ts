import { z } from 'zod'

/** A file or a folder of a git checkout. `inside` is its path from the checkout's root, empty for the root itself. */
const placed = { path: z.string(), name: z.string(), place: z.string(), root: z.string(), inside: z.string(), changedAt: z.string() }

export const openFileSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), ...placed, text: z.string() }),
  /** A picture or a PDF, as a data address. */
  z.object({ kind: z.literal('picture'), ...placed, src: z.string() }),
  z.object({ kind: z.literal('pdf'), ...placed, src: z.string() }),
  z.object({ kind: z.literal('folder'), ...placed }),
])

export type OpenFile = z.infer<typeof openFileSchema>

/** What one machine answers for a path: the file, or why it shows none. */
export const fileAnswerSchema = z.union([z.object({ file: openFileSchema }), z.object({ problem: z.string(), isMissing: z.boolean() })])

export type FileAnswer = z.infer<typeof fileAnswerSchema>

/** Every file of a checkout that git does not ignore, by its path from the root. */
export const treeSchema = z.object({ files: z.array(z.string()) })

export const commitSchema = z.object({ hash: z.string(), title: z.string(), author: z.string(), at: z.string() })

/** A thread, and when it was opened, so git reads no commit older than it. */
export type AskedThread = { readonly id: string; readonly since: string }

export type Commit = z.infer<typeof commitSchema>

/** What can be compared in a checkout: the commits that name a thread, the branch its own is compared with, and the newest commits of the open file or folder. */
export const changesSchema = z.object({ repository: z.string().nullable(), base: z.string().nullable(), isUncommitted: z.boolean(), thread: z.array(commitSchema), commits: z.array(commitSchema) })

/** A diff as git writes it, one part for each commit, without the files it leaves out because they are too large. */
export const diffSchema = z.object({ parts: z.array(z.object({ commit: commitSchema.nullable(), patch: z.string() })), leftOut: z.array(z.string()) })

/** The diffs that are not one commit's. */
export const scopes = ['thread', 'branch', 'uncommitted'] as const

/** The repository and the commit a GitHub address names. */
export function linkedCommit(href: string | undefined): { readonly repository: string; readonly hash: string } | undefined {
  const found = /^https:\/\/(github\.com\/[^/]+\/[^/]+)\/commit\/([0-9a-f]{7,40})$/.exec(href ?? '')
  return found?.[1] === undefined || found[2] === undefined ? undefined : { repository: found[1].toLowerCase(), hash: found[2] }
}

const roots = /^(~|\/(Users|Volumes|home|root|srv|opt|var|private|tmp))\//

const withoutLine = (path: string) => path.replace(/#.*$/, '').replace(/(:\d+){1,2}$/, '')

const decoded = (path: string) => {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

/** The file a link opens: a whole path, or, inside an open file, a path beside it. */
export function linkedFile(href: string | undefined, beside?: string): string | undefined {
  if (href === undefined) return undefined
  const path = withoutLine(decoded(href.replace(/^file:\/\//, '')))
  if (roots.test(path)) return path
  if (beside === undefined || path === '' || /^([a-z][a-z\d+.-]*:|\/)/i.test(path)) return undefined
  const parts = beside.split('/').slice(0, -1)
  for (const part of path.split('/')) {
    if (part === '..') parts.pop()
    else if (part !== '.' && part !== '') parts.push(part)
  }
  return parts.join('/')
}

export const isMarkdown = (name: string) => /\.(md|mdx|markdown)$/i.test(name)

/** The first machine that holds the file, or where it is not and which machines could not say. */
export async function firstHolding(machines: readonly { readonly id: string; readonly name: string; readonly read: () => Promise<FileAnswer> }[]): Promise<{ readonly file: OpenFile; readonly machine: string; readonly on: string } | { readonly problem: string; readonly isMissing: boolean }> {
  const missing: string[] = []
  const problems: string[] = []
  for (const { id, name, read } of machines) {
    const answer = await read().catch((error: unknown): FileAnswer => ({ problem: `${name} did not answer: ${error instanceof Error ? error.message : String(error)}`, isMissing: false }))
    if ('file' in answer) return { file: answer.file, machine: name, on: id }
    if (answer.isMissing) missing.push(name)
    else problems.push(answer.problem)
  }
  const notOn = missing.length === 0 ? [] : [`The file is not on ${missing.join(' or ')}.`]
  return { problem: [...notOn, ...problems].join(' '), isMissing: problems.length === 0 }
}
