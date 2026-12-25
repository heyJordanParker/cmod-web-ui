import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { withChanged } from '../../shared/page-answers.js'
import { taken, withDraft, type Draft, type Drafts } from '../../shared/drafts.js'
import { api, read } from './api.js'

type DraftStore = {
  readonly drafts: Drafts
  readonly write: (key: string, text: string) => void
  /** Puts the answers a page changed into its draft, which can hold newer ones of another device. */
  readonly answer: (key: string, before: string, after: string) => void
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

/** What the server last held of each page's draft. */
const served = new Map<string, string>()

function mirror(key: string, isPage = false): void {
  clearTimeout(mirrors.get(key))
  mirrors.set(
    key,
    setTimeout(() => {
      mirrors.delete(key)
      const draft = useDrafts.getState().drafts[key]
      if (draft === undefined) return
      const sent = read(api.drafts.$put({ json: { key, ...draft, ...(isPage && { before: served.get(key) ?? '' }) } }))
      sent.then((held) => isPage && useDrafts.getState().take({ [key]: held })).catch((error: unknown) => console.error(`cmod-web-ui kept the draft ${key} on this device only: ${error instanceof Error ? error.message : String(error)}`))
    }, 1000),
  )
}

/** The box the person writes in. A thread opens with the cursor in its box, so an empty one is not written in yet. */
const focusedDraft = (drafts: Drafts) => {
  const key = document.activeElement?.closest('[data-draft]')?.getAttribute('data-draft') ?? null
  return key !== null && (drafts[key]?.text ?? '') !== '' ? key : null
}

export const useDrafts = create<DraftStore>()(
  persist(
    (set) => ({
      drafts: {},
      write: (key, text) => {
        const draft = { text, at: Date.now() }
        set(({ drafts }) => ({ drafts: withDraft(drafts, key, draft) }))
        mirror(key)
      },
      answer: (key, before, after) => {
        set(({ drafts }) => ({ drafts: withDraft(drafts, key, { text: withChanged(before, after, drafts[key]?.text ?? ''), at: Date.now() }) }))
        mirror(key, true)
      },
      take: (remote) =>
        set(({ drafts }) => {
          const unsent = Object.entries(remote).filter(([key]) => key.startsWith('page:') && mirrors.has(key))
          const both = unsent.map(([key, { text, at }]) => [key, { text: withChanged(served.get(key) ?? '', drafts[key]?.text ?? '', text), at: Math.max(at, drafts[key]?.at ?? 0) }] as const)
          for (const [key, { text }] of Object.entries(remote)) if (key.startsWith('page:')) served.set(key, text)
          return { drafts: { ...taken(drafts, remote, focusedDraft(drafts)), ...Object.fromEntries(both) } }
        }),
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
