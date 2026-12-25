import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { noticeTooOld } from './components/notice.js'
import { openDrafts, pullDrafts, useDrafts } from './lib/drafts.js'
import { forgetFiles } from './lib/files.js'
import { followCopies } from './lib/copied.js'
import { followEvents } from './lib/events.js'
import { keptVersion } from './lib/kept.js'
import { queries, queryClient } from './lib/query.js'
import { followMissingFiles } from './lib/version.js'
import { router } from './router.js'
import './styles.css'

followEvents()
followCopies()
followMissingFiles(noticeTooOld)
openDrafts()
void forgetFiles(Object.values(useDrafts.getState().drafts).map(({ text }) => text))
pullDrafts()

const kept = 24 * 3_600_000

const keptQueries = new Set(['meta', 'sessions', 'board', 'sidebar', 'usage', 'machines', 'role', 'log', 'messages', 'project', 'post', 'picture', 'page height', 'skills', 'names', 'looks', 'instructions'])

const persister = createAsyncStoragePersister({ storage: { getItem: get, setItem: set, removeItem: del }, key: 'cmod-web-ui:cache', throttleTime: 10_000 })

/** A look saved just before a refresh is not kept yet, and a kept one counts as fresh for a minute. */
const readKeptLooks = () => queryClient.invalidateQueries({ queryKey: queries.looks().queryKey })

const root = document.getElementById('root')
if (root === null) throw new Error('index.html has no #root for the app to draw in.')

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} onSuccess={readKeptLooks} persistOptions={{ persister, maxAge: kept, buster: keptVersion, dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.status === 'success' && keptQueries.has(String(query.queryKey[0])) } }}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  </StrictMode>,
)
