import { z } from 'zod'

const versionSchema = z.object({ version: z.string() })

let isUpdated = false

const isTyping = () => document.activeElement?.closest('[data-draft]') != null

export function checkVersion(): void {
  fetch('/version.json', { cache: 'no-store' })
    .then(async (response) => versionSchema.parse(await response.json()).version)
    .then((version) => {
      isUpdated = version !== __APP_VERSION__
      if (isUpdated && !isTyping()) location.reload()
    })
    .catch((error: unknown) => console.error(`cmod-web-ui could not read the server's version: ${error instanceof Error ? error.message : String(error)}`))
}

export function loadIfUpdated(href: string): void {
  if (isUpdated) location.assign(href)
}

addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') loadIfUpdated(location.href)
})
