import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { PersistQueryClientProvider, removeOldestQuery } from '@tanstack/react-query-persist-client'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { followEvents } from './lib/events.js'
import { queryClient } from './lib/query.js'
import { router } from './router.js'
import './styles.css'

followEvents()

const kept = 24 * 3_600_000

const keptQueries = new Set(['meta', 'sessions', 'board', 'sidebar', 'usage', 'machines'])

const version = '1'

const persister = createSyncStoragePersister({ storage: window.localStorage, key: 'cmod-web-ui:cache', retry: removeOldestQuery })

const root = document.getElementById('root')
if (root === null) throw new Error('index.html has no #root for the app to draw in.')

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: kept, buster: version, dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.status === 'success' && keptQueries.has(String(query.queryKey[0])) } }}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  </StrictMode>,
)
