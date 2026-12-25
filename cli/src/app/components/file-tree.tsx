import type { GitStatusEntry } from '@pierre/trees'
import { FileTree as Tree, useFileTree } from '@pierre/trees/react'
import { useEffect, useRef } from 'react'

// The colors, sizes, and corners T3 Code gives the same tree.
const look = `:host {
  --trees-bg-override: transparent;
  --trees-selected-bg-override: color-mix(in srgb, currentColor 12%, transparent);
  --trees-hover-bg-override: color-mix(in srgb, currentColor 7%, transparent);
  --trees-border-color-override: color-mix(in srgb, currentColor 14%, transparent);
  --trees-font-family-override: var(--font-sans);
  --trees-font-size-override: 0.8125rem;
}
button[data-type='item'], button[data-type='item']::before { border-radius: var(--radius-md); }`

const foldersOver = (path: string): string[] => path.split('/').slice(0, -1).map((_, index, parts) => `${parts.slice(0, index + 1).join('/')}/`)

/** The files of a checkout, or those a diff changes, as a tree. `at` is the open file, or a folder with a slash at its end. */
export function FileTree({ files, at, status, isOpen, label, onPick }: { readonly files: readonly string[]; readonly at: string; readonly status?: readonly GitStatusEntry[]; readonly isOpen: boolean; readonly label: string; readonly onPick: (path: string) => void }) {
  const pick = useRef(onPick)
  pick.current = onPick
  const isPlacing = useRef(false)
  const { model } = useFileTree({
    paths: files,
    density: 'compact',
    flattenEmptyDirectories: true,
    initialExpansion: isOpen ? 'open' : 'closed',
    initialExpandedPaths: [...foldersOver(at), ...(at.endsWith('/') ? [at] : [])],
    search: false,
    unsafeCSS: look,
    ...(status === undefined ? {} : { gitStatus: status }),
    onSelectionChange: (paths) => {
      const path = paths.at(-1)
      if (!isPlacing.current && path !== undefined && !path.endsWith('/')) pick.current(path)
    },
  })
  // A newer list adds and takes out files in place, so the folders a person opened stay open.
  const listed = useRef(files)
  useEffect(() => {
    if (listed.current === files) return
    const [before, now] = [new Set(listed.current), new Set(files)]
    listed.current = files
    model.batch([...[...before].filter((path) => !now.has(path)).map((path) => ({ type: 'remove' as const, path })), ...files.filter((path) => !before.has(path)).map((path) => ({ type: 'add' as const, path }))])
  }, [model, files])
  useEffect(() => {
    const item = at === '' ? null : model.getItem(at)
    if (item === null) return
    isPlacing.current = true
    for (const path of model.getSelectedPaths()) if (path !== at) model.getItem(path)?.deselect()
    for (const path of foldersOver(at)) {
      const folder = model.getItem(path)
      if (folder !== null && 'expand' in folder) folder.expand()
    }
    item.select()
    model.scrollToPath(at, { offset: 'nearest' })
    queueMicrotask(() => (isPlacing.current = false))
  }, [model, at])
  return <Tree model={model} aria-label={label} className="min-h-0 flex-1 overflow-hidden" />
}
