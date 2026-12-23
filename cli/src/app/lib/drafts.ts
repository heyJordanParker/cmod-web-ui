import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { taken, withDraft, type Draft, type Drafts } from '../../shared/drafts.js'
import { api, read } from './api.js'

type DraftStore = {
  readonly drafts: Drafts
  readonly write: (key: string, text: string) => void
  readonly take: (remote: Drafts) => void
}

let unwritten: { readonly name: string; readonly value: string } | null = null
let writing: ReturnType<typeof setTimeout> | undefined
const flush = () => {
  clearTimeout(writing)
  if (unwritten !== null) localStorage.setItem(unwritten.name, unwritten.value)
  unwritten = null
}
addEventListener('pagehide', flush)

const storage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    unwritten = { name, value }
    clearTimeout(writing)
    writing = setTimeout(flush, 300)
  },
  removeItem: (name) => localStorage.removeItem(name),
}

const mirrors = new Map<string, ReturnType<typeof setTimeout>>()

function mirror(key: string, draft: Draft): void {
  clearTimeout(mirrors.get(key))
  mirrors.set(
    key,
    setTimeout(() => {
      mirrors.delete(key)
      read(api.drafts.$put({ json: { key, ...draft } })).catch((error: unknown) => console.error(`cmod-web-ui kept the draft ${key} on this device only: ${error instanceof Error ? error.message : String(error)}`))
    }, 1000),
  )
}

/** The box the person writes in. A thread opens with the cursor in its box, so an empty one is not written in yet. */
const focusedDraft = (drafts: Drafts) => {
  const key = document.activeElement?.closest('[data-draft]')?.getAttribute('data-draft') ?? null
  return key !== null && (drafts[key]?.text ?? '') !== '' ? key : null
}

/** Whether a reload would take something the person is writing. */
export const isWriting = () => focusedDraft(useDrafts.getState().drafts) !== null || document.querySelector('[data-draft] [aria-label="Attached files"]') !== null

export const useDrafts = create<DraftStore>()(
  persist(
    (set) => ({
      drafts: {},
      write: (key, text) => {
        const draft = { text, at: Date.now() }
        set(({ drafts }) => ({ drafts: withDraft(drafts, key, draft) }))
        mirror(key, draft)
      },
      take: (remote) => set(({ drafts }) => ({ drafts: taken(drafts, remote, focusedDraft(drafts)) })),
    }),
    { name: 'cmod-web-ui:drafts', storage: createJSONStorage(() => storage), partialize: ({ drafts }) => ({ drafts }) },
  ),
)

export function pullDrafts(): void {
  read(api.drafts.$get())
    .then((remote) => useDrafts.getState().take(remote))
    .catch((error: unknown) => console.error(`cmod-web-ui read no drafts from your other devices: ${error instanceof Error ? error.message : String(error)}`))
}

export function useDraft(key: string) {
  const text = useDrafts((state) => state.drafts[key]?.text ?? '')
  const write = useDrafts((state) => state.write)
  return { text, setText: (value: string) => write(key, value), clear: () => write(key, '') }
}
