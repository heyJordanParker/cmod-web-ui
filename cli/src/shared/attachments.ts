/** The Board's limit on one file (cmod's board.upload refuses more). */
export const attachmentBytesMax = 4 * 1024 * 1024

export type Picked = { readonly name: string; readonly type: string; readonly size: number }

export type Status = 'uploading' | 'ready' | 'failed'

const extensions: Readonly<Record<string, string>> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/heic': 'heic' }

const two = (n: number) => String(n).padStart(2, '0')

/** A pasted screenshot comes as "image.png" or nameless; it is named by when it was pasted, as macOS names a screenshot. */
export const nameFor = (file: { readonly name: string; readonly type: string }, at: Date): string => {
  if (file.name !== '' && file.name !== 'image.png') return file.name
  const when = `${at.getUTCFullYear()}-${two(at.getUTCMonth() + 1)}-${two(at.getUTCDate())} ${two(at.getUTCHours())}.${two(at.getUTCMinutes())}.${two(at.getUTCSeconds())}`
  return `Pasted image ${when}.${extensions[file.type] ?? 'png'}`
}

export const triage = <Each extends Picked>(files: readonly Each[]): { taken: Each[]; refused: string[] } => ({
  taken: files.filter((file) => file.size <= attachmentBytesMax),
  refused: files.filter((file) => file.size > attachmentBytesMax).map((file) => `${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB; the Board takes files up to 4 MB`),
})

/** An attachment's place in a text: `[name](attachment:<id>)`. A picture drawn whole is `![name](attachment:<id>)`, and no place. */
const place = /(?<!!)\[([^[\]\n]*)\]\(attachment:([\w-]+)\)/g

export type Placed = { readonly id: string; readonly name: string }

export const placeOf = ({ id, name }: Placed): string => `[${name.replace(/[[\]\\\r\n]+/g, ' ').trim()}](attachment:${id})`

/** A line cut at its attachments. */
export const aroundPlaces = (line: string): readonly (string | Placed)[] => {
  const parts: (string | Placed)[] = []
  let at = 0
  for (const match of line.matchAll(place)) {
    if (match.index > at) parts.push(line.slice(at, match.index))
    parts.push({ id: match[2]!, name: match[1]! })
    at = match.index + match[0].length
  }
  return at < line.length ? [...parts, line.slice(at)] : parts
}

/** The attachments a text holds, each once, in the order they stand. */
export const attachedIn = (text: string): readonly Placed[] => [...new Map([...text.matchAll(place)].map(([, name, id]) => [id!, { id: id!, name: name! }])).values()]

export const canSend = (text: string, statusOf: (id: string) => Status): boolean => text.trim() !== '' && attachedIn(text).every(({ id }) => statusOf(id) === 'ready')

/** What a post or reply sends: its words, and the ids of the files in them. */
export const sendable = (text: string): { text: string; attachments?: string[] } => {
  const ids = attachedIn(text).map(({ id }) => id)
  return ids.length === 0 ? { text } : { text, attachments: ids }
}
