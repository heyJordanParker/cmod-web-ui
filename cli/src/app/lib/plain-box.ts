import { stored } from './storage.js'

const noteOf = (text: string) => JSON.stringify({ text, version: __APP_VERSION__ })

/** Notes that a draft broke its box, so it opens as plain text until the text changes or a new version is out. */
export function keepPlain(draft: string, text: string): void {
  try {
    stored.plainBox(draft).write(noteOf(text))
  } catch (error) {
    console.error(`cmod-web-ui could not note that the draft ${draft} stays plain: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export function isPlainBox(draft: string, text: string): boolean {
  const kept = stored.plainBox(draft)
  const note = kept.read()
  if (note === null || note === noteOf(text)) return note !== null
  kept.remove()
  return false
}
