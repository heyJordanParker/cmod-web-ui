import { parsePatchFiles, type FileDiffMetadata, type SupportedLanguages } from '@pierre/diffs'

const isPatch = (lines: readonly string[]) => lines.some((line) => /^@@ -\d+(,\d+)? \+\d+(,\d+)? @@/.test(line))

export function patchOf(code: string, name = 'diff'): string {
  const written = code.split('\n')
  const lines = written.slice(0, Math.max(1, written.findLastIndex((line) => line !== '') + 1))
  if (isPatch(lines)) return lines.some((line) => line.startsWith('+++ ')) ? `${lines.join('\n')}\n` : [`--- ${name}`, `+++ ${name}`, ...lines, ''].join('\n')
  const isSpaced = lines.every((line) => line.trim().length < 2 || line[1] === ' ')
  const body = lines.map((line) => {
    const sign = line.startsWith('+') || line.startsWith('-') ? line.slice(0, 1) : ' '
    const rest = /^[+\- ]/.test(line) ? line.slice(1) : line
    return `${sign}${isSpaced && rest.startsWith(' ') ? rest.slice(1) : rest}`
  })
  const removed = body.filter((line) => !line.startsWith('+')).length
  const added = body.filter((line) => !line.startsWith('-')).length
  return [`--- ${name}`, `+++ ${name}`, `@@ -${removed === 0 ? 0 : 1},${removed} +${added === 0 ? 0 : 1},${added} @@`, ...body, ''].join('\n')
}

const isFile = (title: string | undefined): title is string => title !== undefined && /^\S+\.[a-z0-9]+$/i.test(title)

export function filesOf(code: string, { title, language }: { readonly title?: string | undefined; readonly language?: string | undefined } = {}): FileDiffMetadata[] {
  try {
    const files = parsePatchFiles(patchOf(code, isFile(title) ? title : 'diff.md'), { throwOnError: true }).flatMap((patch) => patch.files)
    return language === undefined ? files : files.map((file) => ({ ...file, lang: language as SupportedLanguages }))
  } catch {
    return []
  }
}
