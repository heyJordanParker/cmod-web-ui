import type { BoardMessage } from '../../shared/board.js'
import { agentIn } from '../../shared/direct.js'
import { byLine, type Quoted } from './text.js'

/** The first and the last line of a part of a post, counted from 0. */
export type Lines = readonly [from: number, to: number]

/** A quote that names no post and is no answer to one says this many words, because fewer stand in many posts. */
const enoughWords = 3

const wordsOf = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

type Words = { readonly words: string; readonly starts: readonly number[] }

const kept = new WeakMap<object, Words>()

/** What a post says in one line, and where each of its lines starts in it. A thread asks for this once per quote, so each post is read once. */
function wordsIn(post: Pick<BoardMessage, 'text' | 'references'>): Words {
  const known = kept.get(post)
  if (known !== undefined) return known
  const starts: number[] = []
  let words = ' '
  for (const line of byLine(post.text, post.references)) {
    starts.push(words.length)
    const said = wordsOf(line)
    if (said !== '') words += `${said} `
  }
  const read = { words, starts }
  kept.set(post, read)
  return read
}

/** The lines of a post that hold every part of a quote, or undefined when one part is not in it. */
export function linesOfQuote(post: Pick<BoardMessage, 'text' | 'references'>, parts: readonly string[]): readonly Lines[] | undefined {
  const { words, starts } = wordsIn(post)
  const lineAt = (at: number) => starts.findLastIndex((start) => start <= at)
  const found: [number, number][] = []
  let from = 0
  for (const part of parts) {
    const said = ` ${wordsOf(part)} `
    const after = words.indexOf(said, from)
    const at = after === -1 ? words.indexOf(said) : after
    if (at === -1) return undefined
    from = at + said.length - 1
    found.push([lineAt(at + 1), lineAt(at + said.length - 2)])
  }
  return found.length === 0 ? undefined : joined(post.text.split('\n'), found)
}

/** Joins parts with nothing but blank lines between them, and takes a code block or a table whole. */
function joined(lines: readonly string[], found: readonly [number, number][]): Lines[] {
  const runs: [number, number][] = []
  for (const [from, to] of found.map((each) => whole(lines, each)).toSorted(([a], [b]) => a - b)) {
    const last = runs.at(-1)
    if (last !== undefined && lines.slice(last[1] + 1, from).every((line) => line.trim() === '')) last[1] = Math.max(last[1], to)
    else runs.push([from, to])
  }
  return runs
}

function whole(lines: readonly string[], [from, to]: Lines): [number, number] {
  let start = from
  let end = to
  let fence: number | undefined
  for (const [index, line] of lines.entries()) {
    if (!/^\s*(```|~~~)/.test(line)) continue
    if (fence === undefined) fence = index
    else {
      if (fence <= end && index >= start) [start, end] = [Math.min(start, fence), Math.max(end, index)]
      fence = undefined
    }
  }
  const isRow = (index: number) => lines[index]?.trimStart().startsWith('|') === true
  while (isRow(start) && isRow(start - 1)) start -= 1
  while (isRow(end) && isRow(end + 1)) end += 1
  return [start, end]
}

const isOfPerson = (post: BoardMessage) => post.author.kind === 'person'

/** A whole message as a quote with nothing but its source, which the page draws as the message. */
export function sourceOf({ id, channel }: Pick<BoardMessage, 'id' | 'channel'>, author: string): string {
  const place = agentIn(channel) === undefined ? channel : 'a direct message'
  return `<cite>${author.replace(/[<>@#]/g, '')} in ${place}, @${id}</cite>`
}

/** What a forwarded post says: the message over it, and a quote with nothing but its source. The Board counts each tag and hashtag of a post, so it repeats none of the original's. */
export function forwarding(message: string, { id, channel }: Pick<BoardMessage, 'id' | 'channel'>, author: string): string {
  const place = agentIn(channel) === undefined ? channel : 'a direct message'
  const source = `> <cite>${author.replace(/[<>@#]/g, '')} in ${place}, @${id}</cite>`
  return message.trim() === '' ? source : `${message.trim()}\n\n${source}`
}

/** The post a quote is of. One with only a source is the whole post it names. One with words is of a person's post: the one it names, else the one its post answers, else the newest one before it in the thread. */
export function postOfQuote({ parts, named }: Quoted, quoting: BoardMessage, posts: readonly BoardMessage[]): string | undefined {
  if (parts.length === 0) return named
  if (named !== undefined && !posts.some((post) => post.id === named)) return named
  const before = posts.filter((post) => post.createdAt < quoting.createdAt && isOfPerson(post)).toReversed()
  const isLong = parts.reduce((sum, part) => sum + wordsOf(part).split(' ').length, 0) >= enoughWords
  const answered = before.filter((post) => post.id === named || post.id === quoting.replyTo)
  return [...answered, ...(isLong ? before : [])].find((post) => linesOfQuote(post, parts) !== undefined)?.id
}
