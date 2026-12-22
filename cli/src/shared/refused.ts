/** A prompt cmod took and the session has not yet answered for. */
export type Sent = { readonly mail: number; readonly text: string }

/** A prompt the session refused. It holds its text only while the box holds another. */
export type Refused = { readonly mail: number; readonly reason: string; readonly text?: string }

/** Gives a refused prompt's text back to an empty box. A new draft keeps the box, and the text stays with the reason. */
export const giveBack = (box: string, { mail, text }: Sent, reason: string): { readonly box: string; readonly refused: Refused } =>
  box.trim() === '' || box === text ? { box: text, refused: { mail, reason } } : { box, refused: { mail, reason, text } }

/** The reasons still worth showing once a text is sent: those whose own text is nowhere else. */
export const stillRefused = (refused: readonly Refused[], sent: string): Refused[] => refused.filter((each) => each.text !== undefined && each.text !== sent)
