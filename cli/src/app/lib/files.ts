import { useQuery } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import { create } from 'zustand'
import { nameFor, triage, type Status } from '../../shared/attachments.js'
import { attachmentHref } from '../../shared/pictures.js'
import { api, read } from './api.js'

/** A file in a text. `href` draws it: the page's own copy until the Board has one. */
export type AttachedFile = { readonly id: string; readonly name: string; readonly type: string; readonly size: number; readonly href: string; readonly status: Status; readonly error?: string | undefined }

/** Every file this page took, by the id its text names it with. A deleted one stays, so undo brings it back. */
const useFiles = create<Readonly<Record<string, AttachedFile>>>(() => ({}))

const base64Of = (file: Blob) =>
  new Promise<string>((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => failed(reader.error ?? new Error('the file could not be read'))
    reader.readAsDataURL(file)
  })

/** The Board's id of a file, or the page's own until it is stored. */
export const idOf = (id: string): string => useFiles.getState()[id]?.id ?? id

export const statusOf = (id: string): Status => useFiles.getState()[id]?.status ?? 'ready'

/** Takes files in, and stores each on the Board. `onStored` runs as each one is there. */
export function takeFiles(given: readonly File[], onStored: () => void): { readonly files: readonly AttachedFile[]; readonly refused: readonly string[] } {
  const at = new Date()
  const { taken, refused } = triage(given.map((file) => ({ file, name: nameFor(file, at), type: file.type, size: file.size })))
  const files = taken.map(({ file, ...rest }) => {
    const id = crypto.randomUUID()
    const attached: AttachedFile = { ...rest, id, href: URL.createObjectURL(file), status: 'uploading' }
    useFiles.setState({ [id]: attached })
    void base64Of(file)
      .then((data) => read(api.board.attachments.$post({ json: { data, name: rest.name, ...(rest.type === '' ? {} : { type: rest.type }) } })))
      .then((stored) => {
        const ready: AttachedFile = { ...attached, id: stored.id, status: 'ready' }
        useFiles.setState({ [id]: ready, [stored.id]: ready })
        onStored()
      })
      .catch((error: unknown) => useFiles.setState({ [id]: { ...attached, status: 'failed', error: error instanceof Error ? error.message : String(error) } }))
    return attached
  })
  return { files, refused }
}

/** The files the post around a text carries. */
export const PostFiles = createContext<readonly { readonly id: string; readonly name: string; readonly type: string; readonly size: number }[]>([])

export function useFile(id: string, name: string): AttachedFile {
  const taken = useFiles((files) => files[id])
  const sent = useContext(PostFiles).find((each) => each.id === id)
  const asked = useQuery({
    queryKey: ['file', id],
    enabled: taken === undefined && sent === undefined,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const answer = await fetch(attachmentHref(id), { method: 'HEAD' })
      if (!answer.ok) throw new Error(`${name} was not stored. Delete it and add it again.`)
      return { type: answer.headers.get('content-type') ?? '', size: Number(answer.headers.get('content-length') ?? 0) }
    },
  })
  if (taken !== undefined) return taken
  const known = sent ?? asked.data
  return { id, name, type: known?.type ?? '', size: known?.size ?? 0, href: attachmentHref(id), status: asked.error === null ? 'ready' : 'failed', error: asked.error?.message }
}

export const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
