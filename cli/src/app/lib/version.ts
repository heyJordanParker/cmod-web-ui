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

/** What to say when a file this page loads later did not come. An old page asks for files the server may not have any more. */
export const reasonOf = async (error: unknown): Promise<string> => {
  const reason = error instanceof Error ? error.message : String(error)
  return /module script failed|dynamically imported module/i.test(reason) && (await checkVersion()) ? 'This page is too old to draw this. Refresh it.' : reason
}

const follow = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useIsBehind = (): boolean => useSyncExternalStore(follow, () => isBehind)
