const keyOf = (draft: string) => `cmod-web-ui:plain:${draft}`

const noteOf = (text: string) => JSON.stringify({ text, version: __APP_VERSION__ })

/** Notes that a draft broke its box, so it opens as plain text until the text changes or a new version is out. */
export function keepPlain(draft: string, text: string): void {
  try {
    localStorage.setItem(keyOf(draft), noteOf(text))
  } catch (error) {
    console.error(`cmod-web-ui could not note that the draft ${draft} stays plain: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export function isPlainBox(draft: string, text: string): boolean {
  const note = localStorage.getItem(keyOf(draft))
  if (note === null || note === noteOf(text)) return note !== null
  localStorage.removeItem(keyOf(draft))
  return false
}
