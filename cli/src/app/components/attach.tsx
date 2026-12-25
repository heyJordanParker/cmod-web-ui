import { Paperclip, X } from 'lucide-react'
import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { attachedIn, type Placed } from '../../shared/attachments.js'
import { useDrafts } from '../lib/drafts.js'
import { takeFiles, useFile, type AttachedFile } from '../lib/files.js'
import { cn } from '../lib/utils.js'
import { FileOpener } from './pill.js'

/** What a message box does with files. */
export type FileBox = {
  readonly put: (files: readonly Placed[], at?: { readonly left: number; readonly top: number }) => void
  readonly takeOut: (id: string) => void
}

/** Files pasted or dropped on a message box. Each stands in its text at once. */
export function useAttachments(draft: string) {
  const box = useRef<FileBox>(null)
  const [refused, setRefused] = useState<readonly string[]>([])
  const [isOver, setOver] = useState(false)
  const add = (given: readonly File[], at?: { readonly left: number; readonly top: number }) => {
    const { files, refused: tooBig } = takeFiles(given)
    setRefused(tooBig)
    if (files.length > 0) box.current?.put(files, at)
  }
  return {
    box,
    draft,
    refused,
    isOver,
    zone: {
      onPaste: (event: ClipboardEvent) => {
        const pasted = [...event.clipboardData.files]
        if (pasted.length === 0) return
        event.preventDefault()
        add(pasted)
      },
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setOver(true)
      },
      onDragLeave: () => setOver(false),
      onDropCapture: (event: DragEvent) => {
        setOver(false)
        if (event.dataTransfer.files.length === 0) return
        event.preventDefault()
        event.stopPropagation()
        add([...event.dataTransfer.files], { left: event.clientX, top: event.clientY })
      },
    },
  }
}

export type Attachments = ReturnType<typeof useAttachments>

function Tile({ id, name, onRemove }: Placed & { readonly onRemove: () => void }) {
  const file = useFile(id, name)
  return (
    <li title={file.error ?? file.name} className={cn('attached-file group relative flex items-center overflow-hidden rounded-lg border border-border bg-background', file.error !== undefined && 'border-destructive/60')}>
      <FileOpener file={file}>
        {(open) => (
          <button type="button" onClick={open} aria-label={`Open ${file.name}`}>
            <Thumbnail file={file} />
          </button>
        )}
      </FileOpener>
      <button type="button" aria-label={`Remove ${file.name}`} onClick={onRemove} className="absolute top-0.5 right-0.5 rounded-full bg-background/90 p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-100">
        <X className="size-3" />
      </button>
    </li>
  )
}

/** Why a file can't be sent from here. */
function Failure({ id, name }: Placed) {
  const { error } = useFile(id, name)
  return error === undefined ? null : <p className="text-[13px] text-destructive">{error}</p>
}

function Thumbnail({ file }: { readonly file: AttachedFile }) {
  if (file.type.startsWith('image/')) return <img src={file.href} alt={file.name} className="size-16 object-cover" />
  return (
    <span className="flex h-9 max-w-48 items-center gap-1.5 pr-6 pl-2 text-xs text-muted-foreground">
      <Paperclip className="size-3.5 shrink-0" />
      <span className="truncate">{file.name}</span>
    </span>
  )
}

/** The files a message box's text holds, in the order they stand. */
export function AttachedFiles({ attached }: { readonly attached: Attachments }) {
  const written = useDrafts((state) => JSON.stringify(attachedIn(state.drafts[attached.draft]?.text ?? '')))
  const placed = JSON.parse(written) as readonly Placed[]
  if (placed.length === 0 && attached.refused.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5 px-1.5">
      {placed.length > 0 && (
        <ul aria-label="Attached files" className="flex flex-wrap gap-2">
          {placed.map((each, index) => (
            <Tile key={index} {...each} onRemove={() => attached.box.current?.takeOut(each.id)} />
          ))}
        </ul>
      )}
      {placed.map((each) => (
        <Failure key={each.id} {...each} />
      ))}
      {attached.refused.map((reason) => (
        <p key={reason} className="text-[13px] text-destructive">
          {reason}
        </p>
      ))}
    </div>
  )
}
