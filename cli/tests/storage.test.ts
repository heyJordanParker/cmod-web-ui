import { afterAll, beforeAll, expect, test } from 'bun:test'
import { browserStore, foldKeys, readingKeys, stored } from '../src/app/lib/storage.js'

const kept = new Map<string, string>()
const before = globalThis.localStorage

beforeAll(() => {
  globalThis.localStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  } as Storage
})
afterAll(() => {
  globalThis.localStorage = before
})

/** As a browser holds it from before: these names and texts stay as they are. */
const held = {
  'cmod-web-ui:sidebar-mode': 'board',
  'cmod-web-ui:sidebar-open': 'false',
  'cmod-web-ui:sidebar-width': '320',
  'cmod-web-ui:last-page': '{"board":"/board?channel=cmod"}',
  'cmod-web-ui:home-channel': 'cmod',
  'cmod-web-ui:board-place': '?channel=cmod',
  'cmod-web-ui:thread-width': '512',
  'cmod-web-ui:search-pane': '{"isOpen":true,"text":"fix"}',
  'cmod-web-ui:agents-filter': '{"project":"cmod","checkout":null}',
  'file-tree': 'open',
  'diff-layout': 'split',
  'cmod-web-ui:plain:thread:th_a': '{"text":"a","version":"1"}',
}

test('what a browser kept is read back, and written under the same name in the same shape', () => {
  for (const [key, value] of Object.entries(held)) kept.set(key, value)
  const entries = [stored.sidebarMode, stored.sidebarOpen, stored.sidebarWidth, stored.lastPages, stored.homeChannel, stored.boardPlace, stored.paneWidth, stored.searchPane, stored.agentsFilter, stored.fileTree, stored.diffLayout, stored.plainBox('thread:th_a')]
  const read = entries.map((entry) => entry.read())
  expect(read).toEqual(['board', false, 320, { board: '/board?channel=cmod' }, 'cmod', '?channel=cmod', 512, { isOpen: true, text: 'fix' }, { project: 'cmod', checkout: null }, 'open', 'split', '{"text":"a","version":"1"}'])
  kept.clear()
  entries.forEach((entry, index) => (entry.write as (value: unknown) => void)(read[index]))
  expect(Object.fromEntries(kept)).toEqual(held)
})

test('folds and the notes of a read text keep their names', () => {
  expect(Object.values(foldKeys)).toEqual(['cmod-web-ui:folded-sections', 'cmod-web-ui:folded-project-sections', 'cmod-web-ui:folded-places', 'cmod-web-ui:agents-shelves', 'cmod-web-ui:agents-unfolded'])
  expect(readingKeys).toEqual({ note: 'cmod-web-ui:reading:', ended: 'cmod-web-ui:ended' })
  browserStore.setItem(readingKeys.ended, 'x')
  expect(browserStore.getItem('cmod-web-ui:ended')).toBe('x')
  browserStore.removeItem(readingKeys.ended)
  expect(kept.has('cmod-web-ui:ended')).toBe(false)
})
