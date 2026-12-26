import { IsRestoringProvider, QueryClientProvider } from '@tanstack/react-query'
import { createStore, del } from 'idb-keyval'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { noticeTooOld } from './components/notice.js'
import { ownName } from './lib/account.js'
import { askBeforeLoss, openDrafts, pullDrafts, useDrafts } from './lib/drafts.js'
import { openReading } from './lib/reading.js'
import { forgetFiles } from './lib/files.js'
import { followCopies } from './lib/copied.js'
import { followEvents } from './lib/events.js'
import { keepAnswers } from './lib/kept.js'
import { queries, queryClient } from './lib/query.js'
import { followTabs, outgoingTexts, sendLeft } from './lib/send.js'
import { followMissingFiles } from './lib/version.js'
import { router } from './router.js'
import './styles.css'

followEvents()
followCopies()
followMissingFiles(noticeTooOld)
openReading(__APP_VERSION__)
openDrafts()
askBeforeLoss()
void forgetFiles([...Object.values(useDrafts.getState().drafts).map(({ text }) => text), ...outgoingTexts()])
sendLeft()
followTabs()
void pullDrafts()

const kept = 24 * 3_600_000

const keptQueries = new Set(['meta', 'sessions', 'board', 'sidebar', 'usage', 'machines', 'role', 'log', 'messages', 'project', 'post', 'picture', 'page height', 'skills', 'names', 'looks', 'instructions'])

const answersStore = createStore(ownName('cmod-web-ui-answers'), 'answers')

/** Where every answer stood in one value until version 1.71.1. */
void del('cmod-web-ui:cache')

const answers = keepAnswers({ client: queryClient, store: () => answersStore, isKept: ({ queryKey }) => keptQueries.has(String(queryKey[0])), age: kept, every: 10_000 })

/** No screen asks the server before the kept answers are back. */
function App() {
  const [isRestoring, setRestoring] = useState(true)
  useEffect(() => {
    void answers.then(() => {
      setRestoring(false)
      // A look saved just before a refresh is not kept yet, and a kept one counts as fresh for a minute.
      void queryClient.invalidateQueries({ queryKey: queries.looks().queryKey })
    })
  }, [])
  return (
    <QueryClientProvider client={queryClient}>
      <IsRestoringProvider value={isRestoring}>
        <RouterProvider router={router} />
      </IsRestoringProvider>
    </QueryClientProvider>
  )
}

const root = document.getElementById('root')
if (root === null) throw new Error('index.html has no #root for the app to draw in.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
