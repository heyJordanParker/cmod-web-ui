import { create } from 'zustand'
import { ahead, bothAnswers, closed, draftsIn, edited, isPageDraft, keptAs, keptInTab, openText, taken, withDraft, type Draft, type Drafts } from '../../shared/drafts.js'
import { withChanged } from '../../shared/page-answers.js'
import { isGuest, ownStorage } from './account.js'
import { api, read } from './api.js'
import { tabStore } from './storage.js'

type DraftStore = {
  readonly drafts: Drafts
  readonly write: (key: string, text: string) => void
  /** Changes a draft from the newest copy any tab of this browser holds. */
  readonly change: (key: string, next: (draft: Draft) => Draft) => void
  readonly take: (remote: Drafts) => void
}

const browser = draftsIn(() => ownStorage)

/** The drafts no copy of is stored yet, on this device or on the server. */
const unstored = new Set<string>()

/** A full or refused store must not stop a letter. The draft still goes to the server, and the next letter tries again. */
function keep(key: string, draft: Draft): void {
  try {
    browser.keep(key, draft)
    unstored.delete(key)
  } catch (error) {
    unstored.add(key)
    console.error(`cmod-web-ui could not store the draft ${key} on this device: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Has the browser ask before it closes a page that holds the only copy of a text. */
export const askBeforeLoss = (): void => window.addEventListener('beforeunload', (event) => unstored.size > 0 && event.preventDefault())

type Entered = (text: string, isOwn: boolean) => void

/** The open boxes, by their draft. */
const boxes = new Map<string, Set<Entered>>()

/** Tells an open box each text its draft takes, and whether it was changed in this page. */
export function followDraft(key: string, entered: Entered): () => void {
  const open = boxes.get(key) ?? new Set()
  boxes.set(key, open.add(entered))
  return () => void open.delete(entered)
}

const tellBoxes = (key: string, { text }: Draft, isOwn: boolean): void => boxes.get(key)?.forEach((entered) => entered(text, isOwn))

const mirrors = new Map<string, ReturnType<typeof setTimeout>>()

/** What the server last held of each page's answers. */
const served = new Map<string, string>()

/** Sends a draft to the person's other devices. A guest's stays in this browser until they sign in. */
function mirror(key: string): void {
  if (isGuest()) return
  clearTimeout(mirrors.get(key))
  mirrors.set(
    key,
    setTimeout(() => {
      mirrors.delete(key)
      const draft = useDrafts.getState().drafts[key]
      if (draft === undefined) return
      const isPage = isPageDraft(key)
      read(api.drafts.$put({ json: { key, ...draft, ...(isPage && { before: served.get(key) ?? '' }) } }))
        .then((held) => {
          unstored.delete(key)
          if (isPage) useDrafts.getState().take({ [key]: held })
        })
        .catch((error: unknown) => console.error(`cmod-web-ui kept the draft ${key} on this device only: ${error instanceof Error ? error.message : String(error)}`))
    }, 1000),
  )
}

export const useDrafts = create<DraftStore>()((set, get) => ({
  drafts: {},
  write: (key, text) => get().change(key, (draft) => ({ ...draft, text, at: Date.now() })),
  change: (key, next) => {
    const mine = get().drafts[key]
    const before = taken(mine === undefined ? {} : { [key]: mine }, browser.read([keptAs(key)]))[key] ?? { text: '', at: 0 }
    const draft = next(before)
    if (draft !== before) keep(key, draft)
    if (draft !== mine) set(({ drafts }) => ({ drafts: withDraft(drafts, key, draft) }))
    if (draft !== before) mirror(key)
    if (draft !== mine) tellBoxes(key, draft, true)
  },
  take: (remote) => {
    const before = get().drafts
    const news = Object.entries(remote).map(([key, theirs]) => {
      const mine = before[key]
      const next = !isPageDraft(key) || mine === undefined ? theirs : bothAnswers(mine, theirs, served.get(key))
      if (isPageDraft(key)) served.set(key, theirs.text)
      return [key, next] as const
    })
    const drafts = taken(before, Object.fromEntries(news))
    if (drafts === before) return
    const changed = Object.entries(drafts).filter(([key, draft]) => draft !== before[key])
    for (const [key, draft] of changed) keep(key, draft)
    set({ drafts })
    for (const [key, draft] of changed) tellBoxes(key, draft, false)
  },
}))

/** Puts the answers a page changed into its draft, which can hold newer ones of another tab or device. */
export const answerInPage = (key: string, before: string, after: string): void => useDrafts.getState().change(key, (draft) => ({ text: withChanged(before, after, draft.text), at: Date.now() }))

/** Where every draft stood in one value until version 1.71.0. */
const together = 'cmod-web-ui:drafts'

/** Reads this browser's drafts, before the page draws a box or forgets a file no draft holds. */
export function openDrafts(): void {
  const { state } = JSON.parse(ownStorage.getItem(together) ?? '{}') as { readonly state?: { readonly drafts?: Drafts } }
  for (const [key, draft] of Object.entries(state?.drafts ?? {})) browser.keep(key, draft)
  ownStorage.removeItem(together)
  for (const [key, draft] of Object.entries(keptInTab(tabStore, tabStore.keys(), Date.now()))) browser.keep(key, draft)
  useDrafts.setState({ drafts: browser.read(ownStorage.keys()) })
}

export function pullDrafts(): Promise<void> {
  return read(api.drafts.$get())
    .then((remote) => {
      useDrafts.getState().take(remote)
      for (const key of Object.keys(ahead(useDrafts.getState().drafts, remote))) if (!mirrors.has(key)) mirror(key)
    })
    .catch((error: unknown) => console.error(`cmod-web-ui read no drafts from your other devices: ${error instanceof Error ? error.message : String(error)}`))
}

export const draftText = (key: string): string => useDrafts.getState().drafts[key]?.text ?? ''

/** Whether a draft holds nothing. What asks this is drawn when that changes, and not at each letter. */
export const useIsBlank = (key: string): boolean => useDrafts((state) => (state.drafts[key]?.text ?? '').trim() === '')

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
