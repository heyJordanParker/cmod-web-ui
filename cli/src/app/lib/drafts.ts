import { create } from 'zustand'
import { ahead, closed, draftsIn, edited, keptAs, keptInTab, openText, taken, withDraft, type Draft, type Drafts } from '../../shared/drafts.js'
import { api, read } from './api.js'

type DraftStore = {
  readonly drafts: Drafts
  readonly write: (key: string, text: string) => void
  /** Changes a draft from the newest copy any tab of this browser holds. */
  readonly change: (key: string, next: (draft: Draft) => Draft) => void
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

export const useDrafts = create<DraftStore>()((set, get) => ({
  drafts: {},
  write: (key, text) => get().change(key, (draft) => ({ ...draft, text, at: Date.now() })),
  change: (key, next) => {
    get().take(browser.read([keptAs(key)]))
    const before = get().drafts[key] ?? { text: '', at: 0 }
    const draft = next(before)
    if (draft === before) return
    browser.keep(key, draft)
    set(({ drafts }) => ({ drafts: withDraft(drafts, key, draft) }))
    mirror(key, draft)
  },
  take: (remote) => {
    const before = get().drafts
    const drafts = taken(before, remote)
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
  for (const [key, draft] of Object.entries(keptInTab(sessionStorage, Object.keys(sessionStorage), Date.now()))) browser.keep(key, draft)
  useDrafts.setState({ drafts: browser.read(Object.keys(localStorage)) })
}

export function pullDrafts(): Promise<void> {
  return read(api.drafts.$get())
    .then((remote) => {
      useDrafts.getState().take(remote)
      for (const [key, draft] of Object.entries(ahead(useDrafts.getState().drafts, remote))) if (!mirrors.has(key)) mirror(key, draft)
    })
    .catch((error: unknown) => console.error(`cmod-web-ui read no drafts from your other devices: ${error instanceof Error ? error.message : String(error)}`))
}

export function useDraft(key: string) {
  const text = useDrafts((state) => state.drafts[key]?.text ?? '')
  const write = useDrafts((state) => state.write)
  return { text, setText: (value: string) => write(key, value), clear: () => write(key, '') }
}

/** An edit of something that exists already, open on every device until it is saved or canceled. Its text is null while none is open. */
export function useEdit(key: string) {
  const text = useDrafts((state) => openText(state.drafts[key]))
  const change = useDrafts((state) => state.change)
  return {
    text,
    setText: (value: string, base?: string) => change(key, (before) => edited(before, value, Date.now(), base)),
    close: () => change(key, (before) => (before.isOpen === true ? closed(Date.now()) : before)),
  }
}
