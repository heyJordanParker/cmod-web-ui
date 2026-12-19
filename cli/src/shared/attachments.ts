/** The Board's limit on one file (cmod's board.upload refuses more). */
export const attachmentBytesMax = 4 * 1024 * 1024

export type Picked = { readonly name: string; readonly type: string; readonly size: number }

export type Pending = { readonly status: 'uploading' | 'ready' | 'failed'; readonly name: string; readonly id?: string | undefined }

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

export const canSend = (text: string, files: readonly Pending[]): boolean => files.every((file) => file.status === 'ready') && (text.trim() !== '' || files.length > 0)

/** What a post or reply sends: its words, or its files' names when it has none, and the uploaded files' ids. */
export const sendable = (text: string, files: readonly Pending[]): { text: string; attachments?: string[] } => {
  const ids = files.flatMap((file) => (file.status === 'ready' && file.id !== undefined ? [file.id] : []))
  const words = text.trim() === '' ? files.map((file) => file.name).join(', ') : text
  return ids.length === 0 ? { text: words } : { text: words, attachments: ids }
}
