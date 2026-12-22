import { useEffect } from 'react'
import { connectionState } from './events.js'
import { queries, queryClient } from './query.js'

/** A wait shorter than this is not reported. */
const noticedAfter = 1000

/** Tells the server when a thread made the person wait for its posts, once it opened or once they left. */
export function useOpeningTime(thread: string, isReady: boolean): void {
  useEffect(() => {
    if (isReady) return
    const from = Date.now()
    return () => {
      const waited = Date.now() - from
      if (waited < noticedAfter) return
      const read = queryClient.getQueryState(queries.thread(thread).queryKey)
      const hasOpened = read?.data !== undefined
      navigator.sendBeacon('/api/opening', new Blob([JSON.stringify({ thread, waited, hasOpened, read: read?.fetchStatus ?? 'none', failed: read?.fetchFailureCount ?? 0, connection: connectionState(), isPhone: matchMedia('(pointer: coarse)').matches })], { type: 'application/json' }))
    }
  }, [thread, isReady])
}
