import { create } from 'zustand'
import { draftsIn, taken, withDraft, type Draft, type Drafts } from '../../shared/drafts.js'
import { api, read } from './api.js'

type DraftStore = {
  readonly drafts: Drafts
  readonly write: (key: string, text: string) => void
  readonly take: (remote: Drafts) => void
}

const browser = draftsIn(() => localStorage)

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

/** The drafts written in this page. A box the page only put the cursor in still takes a newer text. */
const typed = new Set<string>()

const focusedDraft = (drafts: Drafts) => {
  const key = document.activeElement?.closest('[data-draft]')?.getAttribute('data-draft') ?? null
  return key !== null && typed.has(key) && (drafts[key]?.text ?? '') !== '' ? key : null
}

export const useDrafts = create<DraftStore>()((set, get) => ({
  drafts: {},
  write: (key, text) => {
    const draft = { text, at: Date.now() }
    typed.add(key)
    browser.keep(key, draft)
    set(({ drafts }) => ({ drafts: withDraft(drafts, key, draft) }))
    mirror(key, draft)
  },
  take: (remote) => {
    const before = get().drafts
    const drafts = taken(before, remote, focusedDraft(before))
    if (drafts === before) return
    for (const [key, draft] of Object.entries(drafts)) if (draft !== before[key]) browser.keep(key, draft)
    set({ drafts })
  },
}))

/** Where every draft stood in one value until version 1.71.0. */
const together = 'cmod-web-ui:drafts'

/** Reads this browser's drafts, before the page draws a box or forgets a file no draft holds. */
export function openDrafts(): void {
  const { state } = JSON.parse(localStorage.getItem(together) ?? '{}') as { readonly state?: { readonly drafts?: Drafts } }
  for (const [key, draft] of Object.entries(state?.drafts ?? {})) browser.keep(key, draft)
  localStorage.removeItem(together)
  useDrafts.setState({ drafts: browser.read(Object.keys(localStorage)) })
}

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
