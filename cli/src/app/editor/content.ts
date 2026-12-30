import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { aroundPlaces } from '../../shared/attachments.js'
import { labelsByWord } from '../../shared/labels.js'
import { nameOf, partsOf, type Mentionable, type Part, type Tag } from '../../shared/mentions.js'
import { readersOf, skillsFor, type Reader } from '../../shared/skills.js'
import { docOf, writtenIn } from '../lib/draft.js'
import { reads } from '../lib/reading.js'
import type { Knows } from './types.js'

const noSkills: { readonly names: ReadonlyMap<string, readonly Reader[]>; readonly readers: readonly Reader[] } = { names: new Map(), readers: [] }

/** How one box reads a text into what it draws, and what it draws back into text. `knows` gives what the box knows now. */
export function contentOf(knows: () => Knows) {
  const texts = new WeakMap<Node, string>()
  const textOf = (doc: Node): string => {
    const known = texts.get(doc)
    if (known !== undefined) return known
    const text = writtenIn(doc)
    texts.set(doc, text)
    return text
  }

  /** The Skills the readers of a text can run. A text with no slash reads none. */
  const skillsIn = (text: string) => {
    const { skills, audience, workers, known } = knows()
    if (skills === undefined || !text.includes('/')) return noSkills
    const readers = readersOf(text, audience, skills, workers, known.names)
    return { names: skillsFor(readers, audience, skills), readers }
  }
  let skillsNow: { readonly text: string; readonly knows: Knows; readonly found: ReturnType<typeof skillsIn> } | undefined
  const skillsHere = (doc: Node) => {
    const text = textOf(doc)
    if (skillsNow?.text !== text || skillsNow.knows !== knows()) skillsNow = { text, knows: knows(), found: skillsIn(text) }
    return skillsNow.found
  }

  /** A hashtag labels a post on the Board, so a prompt to a session has none. */
  const hashtagsNow = () => (knows().audience.session === undefined && knows().audience.place === undefined ? labelsByWord : undefined)

  /** The name each tag shows, opened by what opens its list, so an edited one is a typed name. A thread shows its title once it is known. */
  const labelOf = ({ kind, id: named }: Tag, written: string): string => {
    const { names, sessions, threads } = knows().known
    if (kind === 'agent' || kind === 'person') return `@${names.find((each) => each.id === named)?.name ?? nameOf(named, sessions as readonly Mentionable[])}`
    if (kind === 'channel') return `@${named}`
    if (kind === 'project') return `@${named.split('/').at(-1) || named}`
    if (kind !== 'thread') return written
    const title = (threads.find((each) => each.id === named)?.title ?? knows().titles.get(named) ?? '').trim()
    return `@${title === '' ? named : title}`
  }

  const drawnPart = ({ text, tag }: Part): JSONContent => {
    if (tag === undefined) return { type: 'text', text }
    const shown = labelOf(tag, text)
    return { type: 'text', text: shown, marks: [{ type: 'tag', attrs: { ...tag, written: text, label: shown } }] }
  }

  /** A text as the blocks the box draws. A pasted one has its typed names as chips too. */
  const read = (text: string, pasted?: { readonly around: string }): JSONContent => {
    const { names } = skillsIn(pasted?.around ?? text)
    const people = pasted === undefined ? [] : knows().known.names
    return reads(
      text,
      () => docOf(text, (line) => aroundPlaces(line).flatMap((piece): JSONContent[] => (typeof piece !== 'string' ? [{ type: 'attachment', attrs: piece }] : partsOf(piece, people, names, hashtagsNow()).map(drawnPart)))),
      () => ({ type: 'doc', content: text.split('\n').map((line) => ({ type: 'paragraph', ...(line !== '' && { content: [{ type: 'text', text: line }] }) })) }),
    )
  }

  return { textOf, skillsHere, hashtagsNow, labelOf, read }
}

export type Content = ReturnType<typeof contentOf>
