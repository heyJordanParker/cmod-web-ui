import { z } from 'zod'

/** The browser's `localStorage`. Every read and write of the app goes through here. */
export const browserStore = {
  getItem: (key: string): string | null => localStorage.getItem(key),
  setItem: (key: string, value: string): void => localStorage.setItem(key, value),
  removeItem: (key: string): void => localStorage.removeItem(key),
  keys: (): string[] => Object.keys(localStorage),
}

/** This tab's `sessionStorage`. Every read and write of the app goes through here. */
export const tabStore = {
  getItem: (key: string): string | null => sessionStorage.getItem(key),
  setItem: (key: string, value: string): void => sessionStorage.setItem(key, value),
  removeItem: (key: string): void => sessionStorage.removeItem(key),
  keys: (): string[] => Object.keys(sessionStorage),
}

/** One thing the browser keeps, under a name it keeps for good: a browser holds what was written under it. */
export type Kept<Value> = { readonly read: () => Value | null; readonly write: (value: Value) => void; readonly remove: () => void }

const keptAs = <Value>(key: string, parse: (text: string) => Value, print: (value: Value) => string): Kept<Value> => ({
  read: () => {
    const kept = browserStore.getItem(key)
    return kept === null ? null : parse(kept)
  },
  write: (value) => browserStore.setItem(key, print(value)),
  remove: () => browserStore.removeItem(key),
})

const text = (key: string) => keptAs<string>(key, (kept) => kept, (value) => value)

const json = <Value>(key: string) => keptAs<Value>(key, (kept) => JSON.parse(kept) as Value, JSON.stringify)

const checked = <Value>(key: string, schema: z.ZodType<Value>) => keptAs<Value>(key, (kept) => schema.parse(JSON.parse(kept)), (value) => JSON.stringify(schema.parse(value)))

export const stored = {
  sidebarMode: text('cmod-web-ui:sidebar-mode'),
  sidebarOpen: checked('cmod-web-ui:sidebar-open', z.boolean()),
  sidebarWidth: checked('cmod-web-ui:sidebar-width', z.number()),
  lastPages: json<Partial<Record<'agents' | 'board', string>>>('cmod-web-ui:last-page'),
  homeChannel: text('cmod-web-ui:home-channel'),
  boardPlace: text('cmod-web-ui:board-place'),
  /** Kept under the name it had when only a thread opened there, so a person's width stays. */
  paneWidth: checked('cmod-web-ui:thread-width', z.number()),
  searchPane: json<object>('cmod-web-ui:search-pane'),
  agentsFilter: json<{ readonly project: string | null; readonly checkout: string | null }>('cmod-web-ui:agents-filter'),
  fileTree: text('file-tree'),
  diffLayout: text('diff-layout'),
  /** That a draft broke its box. */
  plainBox: (draft: string) => text(`cmod-web-ui:plain:${draft}`),
}

/** The names `useFolds` keeps what a person folded and opened under. */
export const foldKeys = {
  sections: 'cmod-web-ui:folded-sections',
  projectSections: 'cmod-web-ui:folded-project-sections',
  places: 'cmod-web-ui:folded-places',
  agentsShelves: 'cmod-web-ui:agents-shelves',
  agentsUnfolded: 'cmod-web-ui:agents-unfolded',
}

/** The names of the notes a page leaves about the text it reads. */
export const readingKeys = { note: 'cmod-web-ui:reading:', ended: 'cmod-web-ui:ended' }
