import { z } from 'zod'

export const openFileSchema = z.object({ path: z.string(), name: z.string(), place: z.string(), text: z.string(), changedAt: z.string() })

export type OpenFile = z.infer<typeof openFileSchema>

/** What one machine answers for a path: the file, or why it shows none. */
export const fileAnswerSchema = z.union([z.object({ file: openFileSchema }), z.object({ problem: z.string(), isMissing: z.boolean() })])

export type FileAnswer = z.infer<typeof fileAnswerSchema>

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
export async function firstHolding(machines: readonly { readonly name: string; readonly read: () => Promise<FileAnswer> }[]): Promise<{ readonly file: OpenFile; readonly machine: string } | { readonly problem: string; readonly isMissing: boolean }> {
  const missing: string[] = []
  const problems: string[] = []
  for (const { name, read } of machines) {
    const answer = await read().catch((error: unknown): FileAnswer => ({ problem: `${name} did not answer: ${error instanceof Error ? error.message : String(error)}`, isMissing: false }))
    if ('file' in answer) return { file: answer.file, machine: name }
    if (answer.isMissing) missing.push(name)
    else problems.push(answer.problem)
  }
  const notOn = missing.length === 0 ? [] : [`The file is not on ${missing.join(' or ')}.`]
  return { problem: [...notOn, ...problems].join(' '), isMissing: problems.length === 0 }
}
