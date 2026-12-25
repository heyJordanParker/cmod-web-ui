import type { JSONContent } from '@tiptap/core'
import { docOf, written } from '../src/app/lib/draft.js'
import { choicesFor, startsName, type Known } from '../src/shared/known.js'
import { hashtagChoices, labelsByWord } from '../src/shared/labels.js'
import { partsOf } from '../src/shared/mentions.js'
import { typedAt } from '../src/shared/typed.js'

export type ReadGiven = { readonly posts: readonly string[]; readonly known: Known }
export type ReadResult = { readonly letters: number; readonly slowest: number; readonly faults: readonly string[] }

/** Runs each letter of each post through the box's own steps: its lists, its names, and its Markdown. */
function readEachLetter({ posts, known }: ReadGiven): ReadResult {
  const now = new Date()
  const faults: string[] = []
  let slowest = 0
  let letters = 0
  const asText = (line: string): JSONContent[] => (line === '' ? [] : [{ type: 'text', text: line }])
  for (const post of posts)
    for (const [index] of post.split('').entries()) {
      const text = post.slice(0, index + 1)
      const line = text.slice(text.lastIndexOf('\n') + 1)
      const started = performance.now()
      try {
        const at = typedAt(line, '', '@', () => true, (query) => startsName(query, known))
        if (at !== undefined) choicesFor(at.query, known, now)
        const hashtag = typedAt(line, '', '#', () => true, (query) => hashtagChoices(query).length > 0)
        if (hashtag !== undefined) hashtagChoices(hashtag.query)
        // What costs more the longer the text is runs at each word, and what runs as a box opens at every 200 letters.
        if (/\W/.test(post[index + 1] ?? ' ')) partsOf(text, known.names, undefined, labelsByWord)
        if (index % 200 === 0 || index === post.length - 1) written(docOf(text, asText).content)
      } catch (error) {
        faults.push(`The letter ${index + 1} of "${post.slice(0, 60)}" throws: ${String(error)}`)
        break
      }
      slowest = Math.max(slowest, performance.now() - started)
      letters++
    }
  return { letters, slowest, faults }
}

declare const self: Worker
self.onmessage = ({ data }: MessageEvent<ReadGiven>) => self.postMessage(readEachLetter(data))
