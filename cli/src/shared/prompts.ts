import type { Message } from './schemas.js'

const peerFraming = /^(?:Another Claude session sent a message:\n)?<cross-session-message ([^>]*)>\n?([\s\S]*?)\n*(?:<artifact-content-authored-by-others\/>[\s\S]*?)?<\/cross-session-message>/

const cmodFraming = /^<cmod-message([^>]*)>\n?([\s\S]*?)\n*<\/cmod-message>/

const boardEvent = /<board-event>([\s\S]*?)<\/board-event>/

type Posted = { readonly message?: { readonly channel?: string; readonly text?: string }; readonly actor?: { readonly name?: string } }

const postedIn = (inner: string): Posted | undefined => {
  const event = boardEvent.exec(inner)?.[1]
  if (event === undefined) return undefined
  try {
    return JSON.parse(event) as Posted
  } catch {
    return undefined
  }
}

/** Who a prompt came from, and its text without the tags cmod and Claude Code carry it in. */
export function promptOf(message: Message): { readonly from?: string; readonly text: string } {
  const text = message.text ?? ''
  const framed = peerFraming.exec(text) ?? cmodFraming.exec(text)
  if (framed === null) return { text }
  const inner = (framed[2] ?? '').trim()
  const posted = postedIn(inner)
  const from = /(?:^| )from-name="([^"]*)"/.exec(framed[1] ?? '')?.[1] ?? posted?.actor?.name
  return { ...(from === undefined ? {} : { from }), text: posted === undefined ? inner : `**#${posted.message?.channel ?? ''}** ${posted.message?.text ?? ''}` }
}
