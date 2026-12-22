import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { pullDrafts } from './lib/drafts.js'
import { followEvents } from './lib/events.js'
import { queryClient } from './lib/query.js'
import { loadIfUpdated } from './lib/version.js'
import { router } from './router.js'
import './styles.css'

followEvents()
pullDrafts()
router.subscribe('onBeforeNavigate', ({ toLocation }) => loadIfUpdated(toLocation.href))

const kept = 24 * 3_600_000

const keptQueries = new Set(['meta', 'sessions', 'board', 'sidebar', 'usage', 'machines', 'role', 'log', 'messages', 'project', 'post'])

const persister = createAsyncStoragePersister({ storage: { getItem: get, setItem: set, removeItem: del }, key: 'cmod-web-ui:cache', throttleTime: 10_000 })

const root = document.getElementById('root')
if (root === null) throw new Error('index.html has no #root for the app to draw in.')

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: kept, buster: __APP_VERSION__, dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.status === 'success' && keptQueries.has(String(query.queryKey[0])) } }}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  </StrictMode>,
)
