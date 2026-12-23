import { useSyncExternalStore } from 'react'
import { z } from 'zod'

const versionSchema = z.object({ version: z.string() })

const listeners = new Set<() => void>()

let isBehind = false

/** Answers whether the server has a newer version than this page. The page never takes it by itself. */
export const checkVersion = (): Promise<boolean> =>
  fetch('/version.json', { cache: 'no-store' })
    .then(async (response) => versionSchema.parse(await response.json()).version)
    .then((version) => {
      isBehind = version !== __APP_VERSION__
      for (const listener of listeners) listener()
      return isBehind
    })
    .catch((error: unknown) => {
      console.error(`cmod-web-ui could not read the server's version: ${error instanceof Error ? error.message : String(error)}`)
      return isBehind
    })

const follow = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useIsBehind = (): boolean => useSyncExternalStore(follow, () => isBehind)

const missing = new WeakSet<object>()

/** Remembers the errors of files this page asked for and did not get, before anything on the page sees them. */
export const followMissingFiles = (onOld: () => void): void =>
  window.addEventListener('vite:preloadError', ({ payload }) => {
    missing.add(payload)
    void checkVersion().then((isOld) => isOld && onOld())
  })

/** Answers whether an error is only a file of this page's version that the server no longer has. The page's one notice says so. */
export const isOfOldPage = async (error: unknown): Promise<boolean> => typeof error === 'object' && error !== null && missing.has(error) && (await checkVersion())
