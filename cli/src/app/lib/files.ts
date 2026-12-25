import { createStore, delMany, get, keys, set } from 'idb-keyval'
import { useQuery } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import { create } from 'zustand'
import { attachedIn, nameFor, triage } from '../../shared/attachments.js'
import { attachmentHref } from '../../shared/pictures.js'
import { ownName } from './account.js'
import { api, read } from './api.js'

/** A file in a text. `href` draws it: this device's own copy until a message with it is sent. */
export type AttachedFile = { readonly id: string; readonly name: string; readonly type: string; readonly size: number; readonly href: string; readonly error?: string | undefined }

type Held = AttachedFile & { readonly file: Blob; readonly stored?: string }

/** The files of the drafts of this device, by the id their text names them with. A deleted one stays until the page closes, so undo brings it back. */
const useFiles = create<Readonly<Record<string, Held>>>(() => ({}))

const store = createStore(ownName('cmod-web-ui-files'), 'files')

const hold = (id: string, file: Blob, name: string, stored?: string): Held => {
  const held: Held = { id, name, type: file.type, size: file.size, href: URL.createObjectURL(file), file, ...(stored === undefined ? {} : { stored }) }
  useFiles.setState({ [id]: held })
  return held
}

/** An id this device gave a file, which no Board knows. */
const isOwn = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(id)

/** Takes files in. Nothing leaves this device until their message is sent. */
export function takeFiles(given: readonly File[]): { readonly files: readonly AttachedFile[]; readonly refused: readonly string[] } {
  const at = new Date()
  const { taken, refused } = triage(given.map((file) => ({ file, name: nameFor(file, at), type: file.type, size: file.size })))
  const files = taken.map(({ file, name }) => {
    const id = crypto.randomUUID()
    void set(id, new File([file], name, { type: file.type }), store)
    return hold(id, file, name)
  })
  return { files, refused }
}

const base64Of = (file: Blob) =>
  new Promise<string>((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => failed(reader.error ?? new Error('the file could not be read'))
    reader.readAsDataURL(file)
  })

const fromDevice = async (id: string): Promise<Held | undefined> => {
  const file = await get<File>(id, store)
  return file === undefined ? undefined : hold(id, file, file.name)
}

/** Stores the files of a message as it is sent, each once, and names them in its text by their ids on the Board. */
export async function storedIn(text: string): Promise<string> {
  const ids = await Promise.all(
    attachedIn(text).filter(({ id }) => isOwn(id)).map(async ({ id, name }) => {
      const held = useFiles.getState()[id] ?? (await fromDevice(id))
      if (held === undefined) throw new Error(`${name} is on the device you added it on.`)
      if (held.stored !== undefined) return [id, held.stored] as const
      const { id: stored } = await read(api.board.attachments.$post({ json: { data: await base64Of(held.file), name, ...(held.type === '' ? {} : { type: held.type }) } }))
      useFiles.setState({ [id]: { ...held, stored } })
      return [id, stored] as const
    }),
  )
  return ids.reduce((now, [id, stored]) => now.replaceAll(`(attachment:${id})`, `(attachment:${stored})`), text)
}

/** Forgets each file no draft and no message on its way holds: a deleted one, and one that was sent. */
export async function forgetFiles(texts: readonly string[]): Promise<void> {
  const kept = new Set(texts.flatMap(attachedIn).map(({ id }) => id))
  await delMany((await keys<string>(store)).filter((id) => !kept.has(id)), store)
}

/** The files the post around a text carries. */
export const PostFiles = createContext<readonly { readonly id: string; readonly name: string; readonly type: string; readonly size: number }[]>([])

export function useFile(id: string, name: string): AttachedFile {
  const held = useFiles((files) => files[id])
  const sent = useContext(PostFiles).find((each) => each.id === id)
  const asked = useQuery({
    queryKey: ['file', id],
    enabled: held === undefined && sent === undefined,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      if (isOwn(id)) {
        const file = await fromDevice(id)
        if (file === undefined) throw new Error('This file is on the device you added it on.')
        return file
      }
      const answer = await fetch(attachmentHref(id))
      if (!answer.ok) throw new Error('The Board has no such file.')
      const { type, size } = await answer.blob()
      return { type, size }
    },
  })
  if (held !== undefined) return held
  const known = sent ?? asked.data
  return { id, name, type: known?.type ?? '', size: known?.size ?? 0, href: attachmentHref(id), error: asked.error?.message }
}

export const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
