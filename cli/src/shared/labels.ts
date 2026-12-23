import { outsideCode } from './mentions.js'

/** What a post is. One that asks waits on the person's answer. */
export type LabelDefinition = { readonly name: string; readonly description: string; readonly buttons: readonly string[]; readonly asks: boolean }

export const labelDefinitions: Readonly<Record<string, LabelDefinition>> = {
  proposal: { name: 'Proposal', description: 'A proposal for you to approve', buttons: ['Approve'], asks: true },
  options: { name: 'Options', description: 'Options for you to pick from', buttons: [], asks: true },
  question: { name: 'Question', description: 'A question for you to answer', buttons: [], asks: true },
  answer: { name: 'Answer', description: 'An answer to what you wrote', buttons: [], asks: false },
  result: { name: 'Result', description: 'The finished work you asked for', buttons: [], asks: false },
}

export const labelHref = '#label/'

export const hashtagValue = 'hashtag'

const hashtag = /(?<![\w#/&[])#([a-z][a-z0-9-]*)(?![\w:/-])/gi

const definedIn = (part: string) => [...part.matchAll(hashtag)].map((match) => (match[1] ?? '').toLowerCase()).filter((word) => labelDefinitions[word] !== undefined)

export const hashtagsOf = (text: string): readonly string[] => {
  const found: string[] = []
  outsideCode(text, (part) => (found.push(...definedIn(part)), part))
  return [...new Set(found)]
}

export const labelChanges = (text: string, labels: Readonly<Record<string, string>>): { readonly set: Record<string, string>; readonly unset: string[] } => {
  const words = hashtagsOf(text)
  return {
    set: Object.fromEntries(words.filter((word) => labels[word] === undefined).map((word) => [word, hashtagValue])),
    unset: Object.entries(labels).filter(([key, value]) => value === hashtagValue && !words.includes(key)).map(([key]) => key),
  }
}

export const linkHashtags = (text: string): string =>
  outsideCode(text, (part) => part.replace(hashtag, (whole, word: string) => (labelDefinitions[word.toLowerCase()] === undefined ? whole : `[${whole}](${labelHref}${word.toLowerCase()})`)))
