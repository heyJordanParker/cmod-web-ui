import { z } from 'zod'

const versionSchema = z.object({ version: z.string() })

let isUpdated = false

const isTyping = () => document.activeElement?.closest('[data-draft]') != null

export function checkVersion(): void {
  fetch('/version.json', { cache: 'no-store' })
    .then(async (response) => versionSchema.parse(await response.json()).version)
    .then((version) => {
      isUpdated = version !== __APP_VERSION__
      loadWhenHidden()
    })
    .catch((error: unknown) => console.error(`cmod-web-ui could not read the server's version: ${error instanceof Error ? error.message : String(error)}`))
}

export function loadIfUpdated(): void {
  if (isUpdated) location.reload()
}

/** An open page never reloads in front of the person. It takes a new version while it is hidden. */
function loadWhenHidden(): void {
  if (document.visibilityState === 'hidden' && !isTyping()) loadIfUpdated()
}

addEventListener('visibilitychange', loadWhenHidden)

addEventListener('vite:preloadError', loadIfUpdated)
