import { hashtag, outsideCode, ranked, type Choice } from './mentions.js'
import { byPicks, type Picks } from './picks.js'

/** What a post is. One that asks waits on the person's answer. */
export type LabelDefinition = { readonly name: string; readonly description: string; readonly asks: boolean }

export const labelDefinitions: Readonly<Record<string, LabelDefinition>> = {
  proposal: { name: 'Proposal', description: 'A proposal to approve', asks: true },
  options: { name: 'Options', description: 'Options to pick from', asks: true },
  question: { name: 'Question', description: 'A question to answer', asks: true },
  answer: { name: 'Answer', description: 'An answer to a question', asks: false },
  report: { name: 'Report', description: 'Finished work', asks: false },
  result: { name: 'Report', description: 'Finished work', asks: false },
}

export const labelsByWord: ReadonlyMap<string, LabelDefinition> = new Map(Object.entries(labelDefinitions))

/** The hashtags the # list offers. #result is what older posts say for #report. */
const offered = [...labelsByWord.keys()].filter((word) => word !== 'result')

export const hashtagChoices = (query: string, picks: Picks = {}): Choice[] =>
  ranked(query, offered, (word) => word, byPicks(picks, (word) => `label:${word}`, (a, b) => offered.indexOf(a) - offered.indexOf(b))).map((word) => ({ group: 'Hashtags', kind: 'label', id: word, label: `#${word}`, detail: labelDefinitions[word]?.description ?? '', written: `#${word}` }))

const isQuoted = (line: string) => /^\s*>/.test(line)

/**
 * What a post is. The Board labels a post that asks. One that asks nothing says so by its own hashtag,
 * and a hashtag it quotes is another writer's.
 */
export const labelOf = ({ text, labels }: { readonly text: string; readonly labels: Readonly<Record<string, string>> }): string | null =>
  [...labelsByWord.keys()].find((word) => labels[word] !== undefined) ?? hashtagsOf(text.split('\n').filter((line) => !isQuoted(line)).join('\n')).find((word) => labelsByWord.get(word)?.asks === false) ?? null

export const labelHref = '#label/'

const definedIn = (part: string) => [...part.matchAll(hashtag)].map((match) => (match[1] ?? '').toLowerCase()).filter((word) => labelDefinitions[word] !== undefined)

export const hashtagsOf = (text: string): readonly string[] => {
  const found: string[] = []
  outsideCode(text, (part) => (found.push(...definedIn(part)), part))
  return [...new Set(found)]
}

export const hashtagValue = 'hashtag'

export const labelChanges = (text: string, labels: Readonly<Record<string, string>>): { readonly set: Record<string, string>; readonly unset: string[] } => {
  const words = hashtagsOf(text)
  return {
    set: Object.fromEntries(words.filter((word) => labels[word] === undefined).map((word) => [word, hashtagValue])),
    unset: Object.entries(labels).filter(([key, value]) => value === hashtagValue && !words.includes(key)).map(([key]) => key),
  }
}

export const linkHashtags = (text: string): string =>
  outsideCode(text, (part) => part.replace(hashtag, (whole, word: string) => (labelDefinitions[word.toLowerCase()] === undefined ? whole : `[${whole}](${labelHref}${word.toLowerCase()})`)))
