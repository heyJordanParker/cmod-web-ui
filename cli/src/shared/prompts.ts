import type { Message } from './schemas.js'

const peerFraming = /^(?:Another Claude session sent a message:\n)?<cross-session-message ([^>]*)>\n?([\s\S]*?)\n*(?:<artifact-content-authored-by-others\/>[\s\S]*?)?<\/cross-session-message>/

const boardEvent = /<board-event>([\s\S]*?)<\/board-event>/

export function promptOf(message: Message): { readonly from?: string; readonly text: string } {
  const text = message.text ?? ''
  const framed = peerFraming.exec(text)
  if (framed === null) return { text }
  const from = /(?:^| )from-name="([^"]*)"/.exec(framed[1] ?? '')?.[1]
  const inner = (framed[2] ?? '').trim()
  const event = boardEvent.exec(inner)?.[1]
  if (event !== undefined) {
    try {
      const posted = JSON.parse(event) as { readonly message?: { readonly channel?: string; readonly text?: string } }
      return { ...(from === undefined ? {} : { from }), text: `**#${posted.message?.channel ?? ''}** ${posted.message?.text ?? ''}` }
    } catch {
      return { ...(from === undefined ? {} : { from }), text: inner }
    }
  }
  return { ...(from === undefined ? {} : { from }), text: inner }
}
