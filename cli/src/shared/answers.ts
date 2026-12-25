import type { BoardMessage } from './board.js'

/** An answer a post offers, sent as it is written. */
export type Answer = { readonly text: string; readonly line: string; readonly isRecommended: boolean }

const replies = /^\*\*Replies\*\*[^\n]*\n+((?:(?:\d+\. |[ \t]+\S)[^\n]*(?:\n|$))+)/m

const fence = /^```[\s\S]*?^```/gm

const recommended = /\(recommended\)\.?/i

/** An answer with a part to fill in, such as `<what looks wrong>`, is no whole answer. */
const isWhole = (item: string) => !/<[^<>\n]+>/.test(item.split('\n', 1)[0] ?? '')

function repliesIn(text: string): { readonly from: number; readonly to: number; readonly items: readonly string[] } | undefined {
  const found = replies.exec(text.replace(fence, (code) => code.replace(/[^\n]/g, ' ')))
  if (found === null) return undefined
  return { from: found.index, to: found.index + found[0].length, items: (found[1] ?? '').split(/^(?=\d+\. )/m) }
}

const answerOf = (item: string): Answer => {
  const [first = '', ...rest] = item.split('\n')
  const text = first.replace(/^\d+\. /, '')
  return { text: text.split(recommended).map((part) => part.trim()).filter((part) => part !== '').join(' '), line: rest.map((each) => each.trim()).join(' ').trim(), isRecommended: recommended.test(text) }
}

/** The answers an agent's post offers: the list under **Replies**, or Approve on a Proposal without one. */
export function answersOf({ text, labels, by }: Pick<BoardMessage, 'text' | 'labels'> & { readonly by: { readonly actor: string } }): readonly Answer[] {
  if (by.actor === 'person') return []
  const written = repliesIn(text)
  if (written !== undefined) return written.items.filter(isWhole).map(answerOf)
  return labels['proposal'] === undefined ? [] : [{ text: 'Approve', line: '', isRecommended: false }]
}

/** The post's text without the answers the list on the message box holds. */
export function withoutAnswers(text: string): string {
  const written = repliesIn(text)
  if (written === undefined) return text
  const kept = written.items.filter((item) => !isWhole(item))
  return text.slice(0, written.from) + (kept.length === 0 ? '' : `**Replies**\n${kept.join('').trimEnd()}\n`) + text.slice(written.to)
}
