import { Loader2, Paperclip, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { canSend, nameFor, sendable, triage, type Pending } from '../../shared/attachments.js'
import { api, read } from '../lib/api.js'
import { keepIn, keptIn } from '../lib/useKeptState.js'
import { cn } from '../lib/utils.js'

type Attached = Pending & { readonly key: string; readonly type: string; readonly preview?: string | undefined; readonly error?: string | undefined }

const base64Of = (file: Blob) =>
  new Promise<string>((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => failed(reader.error ?? new Error('the file could not be read'))
    reader.readAsDataURL(file)
  })

/** Files pasted or dropped into a composer, each uploaded to the Board as it arrives, so the message sends once they are stored. */
export function useAttachments(box: string) {
  const [files, setFiles] = useState<readonly Attached[]>(() => keptIn(`files ${box}`) ?? [])
  const [refused, setRefused] = useState<readonly string[]>([])
  const [isOver, setOver] = useState(false)
  const shown = useRef(files)
  shown.current = files
  useEffect(() => () => shown.current.forEach((file) => file.preview !== undefined && URL.revokeObjectURL(file.preview)), [])
  useEffect(() => {
    const stored = files.filter((file) => file.status === 'ready')
    keepIn(`files ${box}`, stored.length === 0 ? null : stored.map((file) => ({ ...file, preview: file.preview === undefined ? undefined : `/api/board/attachments/${file.id}` })))
  }, [box, files])
  const change = (key: string, to: Partial<Attached>) => setFiles((now) => now.map((file) => (file.key === key ? { ...file, ...to } : file)))
  const add = useCallback((given: readonly File[]) => {
    const at = new Date()
    const named = given.map((file) => ({ file, name: nameFor(file, at), type: file.type, size: file.size }))
    const { taken, refused: tooBig } = triage(named)
    setRefused(tooBig)
    for (const { file, name, type } of taken) {
      const key = crypto.randomUUID()
      const preview = type.startsWith('image/') ? URL.createObjectURL(file) : undefined
      setFiles((now) => [...now, { key, name, type, preview, status: 'uploading' }])
      void base64Of(file)
        .then((data) => read(api.board.attachments.$post({ json: { data, name, ...(type === '' ? {} : { type }) } })))
        .then((stored) => change(key, { status: 'ready', id: stored.id }))
        .catch((error: unknown) => change(key, { status: 'failed', error: error instanceof Error ? error.message : String(error) }))
    }
  }, [])
  const remove = (key: string) =>
    setFiles((now) => {
      const gone = now.find((file) => file.key === key)
      if (gone?.preview !== undefined) URL.revokeObjectURL(gone.preview)
      return now.filter((file) => file.key !== key)
    })
  const clear = () => {
    files.forEach((file) => file.preview !== undefined && URL.revokeObjectURL(file.preview))
    setFiles([])
    setRefused([])
  }
  const onPaste = (event: ClipboardEvent) => {
    const pasted = [...event.clipboardData.files]
    if (pasted.length === 0) return
    event.preventDefault()
    add(pasted)
  }
  const onDragOver = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    setOver(true)
  }
  const onDrop = (event: DragEvent) => {
    setOver(false)
    if (event.dataTransfer.files.length === 0) return
    event.preventDefault()
    add([...event.dataTransfer.files])
  }
  return {
    files,
    refused,
    isOver,
    clear,
    remove,
    canSend: (text: string) => canSend(text, files),
    body: (text: string) => sendable(text, files),
    zone: { onPaste, onDragOver, onDragLeave: () => setOver(false), onDrop },
  }
}

export type Attachments = ReturnType<typeof useAttachments>

/** The files waiting in a composer: a thumbnail for a picture, a chip for any other file, each removable. */
export function AttachedFiles({ attached }: { readonly attached: Attachments }) {
  if (attached.files.length === 0 && attached.refused.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5 px-1.5">
      {attached.files.length > 0 && (
        <ul aria-label="Attached files" className="flex flex-wrap gap-2">
          {attached.files.map((file) => (
            <li key={file.key} title={file.error ?? file.name} className={cn('group relative flex items-center overflow-hidden rounded-lg border border-border bg-background', file.status === 'failed' && 'border-destructive/60')}>
              {file.preview !== undefined ? (
                <img src={file.preview} alt={file.name} className={cn('size-16 object-cover', file.status === 'uploading' && 'opacity-50')} />
              ) : (
                <span className="flex h-9 max-w-48 items-center gap-1.5 px-2 text-xs text-muted-foreground">
                  <Paperclip className="size-3.5 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </span>
              )}
              {file.status === 'uploading' && <Loader2 aria-label="Uploading" className="absolute inset-0 m-auto size-4 animate-spin text-foreground" />}
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => attached.remove(file.key)} className="absolute top-0.5 right-0.5 rounded-full bg-background/90 p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-foreground">
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {attached.files.some((file) => file.status === 'failed') && <p className="text-[13px] text-destructive">{attached.files.find((file) => file.status === 'failed')?.error}</p>}
      {attached.refused.map((reason) => (
        <p key={reason} className="text-[13px] text-destructive">
          {reason}
        </p>
      ))}
    </div>
  )
}
