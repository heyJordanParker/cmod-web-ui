import { describe, expect, test } from 'bun:test'
import type { Element, Nodes } from 'hast'
import type { BoardMessage } from '../src/shared/board.js'
import { forwarding, linesOfQuote, postOfQuote } from '../src/app/lib/quoted.js'
import { messageLinked, messageNamed } from '../src/shared/quotes.js'
import { markdownOf, quotedIn, treeOf, withQuotesEnded } from '../src/app/lib/text.js'

const post = (id: string, text: string, more: Partial<BoardMessage> = {}) => ({ id, thread: 'th_1', text, re: 'th_1', replyTo: null, createdAt: `2026-12-26T10:0${id.at(-1)}:00Z`, author: { kind: 'person', handle: 'person', name: 'Jordan' }, ...more }) as BoardMessage

const agent = { author: { kind: 'agent', handle: 'a1b2c3d4', name: 'dent' } } as Partial<BoardMessage>

function quoteIn(text: string) {
  const find = (node: Nodes): Element | undefined => (node.type === 'element' && node.tagName === 'blockquote' ? node : 'children' in node ? (node.children as Nodes[]).map(find).find((each) => each !== undefined) : undefined)
  return quotedIn(find(treeOf(withQuotesEnded(markdownOf(text))))!)
}

const message = ['The menu is **too long**.', '', '@[person+ag_1] can we fold it? It hides my text.', 'And the date is unclear.', '', 'Ship it after.'].join('\n')

describe('a quote of a person shows the lines of their message', () => {
  test('a quote that leaves words out finds the whole lines it takes', () => {
    expect(linesOfQuote(post('p1', message), quoteIn('> can we fold it?').parts)).toEqual([[2, 2]])
  })

  test('parts around three dots are lines of their own, joined when only blank lines stand between', () => {
    expect(linesOfQuote(post('p1', message), quoteIn('> The menu is too long.\n>\n> ... can we fold it?').parts)).toEqual([[0, 2]])
    expect(linesOfQuote(post('p1', message), quoteIn('> The menu is too long. … Ship it after.').parts)).toEqual([[0, 0], [5, 5]])
  })

  test('a quote with a word the message does not hold is no quote of it', () => {
    expect(linesOfQuote(post('p1', message), quoteIn('> can we delete it?').parts)).toBeUndefined()
  })

  test('a line under the quote stays the writer\'s own', () => {
    expect(quoteIn('> can we fold it?\n> <cite>Jordan, 12-26, @th_abcdefghijkl-p1</cite>\nProblem: it is long').parts).toEqual(['can we fold it?'])
  })

  test('a code block is taken whole', () => {
    expect(linesOfQuote(post('p1', 'Run this:\n```\ncd app\nbun test\n```\nThen stop.'), ['bun test'])).toEqual([[1, 4]])
  })
})

describe('a quote finds the message it repeats', () => {
  const posts = [post('p1', 'yes, fold it now'), post('p2', message), post('p3', 'yes, fold it now'), post('p4', 'fold it now please', agent)]

  test('the newest message of a person before it that holds the words', () => {
    expect(postOfQuote(quoteIn('> yes, fold it now'), post('p5', '', agent), posts)).toBe('p3')
  })

  test('the message the reply answers comes first', () => {
    expect(postOfQuote(quoteIn('> yes, fold it now'), post('p5', '', { ...agent, replyTo: 'p1' }), posts)).toBe('p1')
  })

  test('a message its cite names in another thread', () => {
    expect(postOfQuote(quoteIn('> anything\n> <cite>Jordan, 12-25, @th_abcdefghijkl-7rm4pj</cite>'), post('p5', '', agent), posts)).toBe('th_abcdefghijkl-7rm4pj')
  })

  test('two words are found only in the message the reply answers', () => {
    expect(postOfQuote(quoteIn('> fold it'), post('p5', '', agent), posts)).toBeUndefined()
    expect(postOfQuote(quoteIn('> fold it'), post('p5', '', { ...agent, replyTo: 'p2' }), posts)).toBe('p2')
  })
})

describe('a forwarded post is a quote with nothing but its source', () => {
  const original = post('th_abcdefghijkl-7rm4pj', 'The menu is @[person+ag_1] too long. #proposal', { ...agent, channel: 'copium' })
  const words = forwarding('check this', original, 'jarvis')

  test('it holds the message and names the original, and repeats none of it', () => {
    expect(words).toBe('check this\n\n> <cite>jarvis in copium, @th_abcdefghijkl-7rm4pj</cite>')
  })

  test('with no message it is the source alone', () => {
    expect(forwarding(' ', original, 'jarvis')).toBe('> <cite>jarvis in copium, @th_abcdefghijkl-7rm4pj</cite>')
  })

  test('a message with the original in it already is sent as it is written', () => {
    expect(forwarding(`${words}\n\nand this`, original, 'jarvis')).toBe(`${words}\n\nand this`)
  })

  test('a direct message says so, and a name can call nobody', () => {
    expect(forwarding('', { ...original, channel: 'dm/ag_1' }, '#1 <b>@jarvis')).toBe('> <cite>1 bjarvis in a direct message, @th_abcdefghijkl-7rm4pj</cite>')
  })

  test('it finds the original, whoever wrote it and wherever it stands', () => {
    const quote = quoteIn(words)
    expect(quote.parts).toEqual([])
    expect(postOfQuote(quote, post('p5', words), [])).toBe(original.id)
    expect(postOfQuote(quote, post('p5', words), [original])).toBe(original.id)
  })

  test('a quote with no words and no source is of nothing', () => {
    expect(postOfQuote({ parts: [], named: undefined }, post('p5', ''), [post('p1', message)])).toBeUndefined()
  })
})

describe('a whole message stands in a box', () => {
  test('its link or its reference is the message, a file or another page opened by a link is not', () => {
    expect(messageLinked('https://macbook.tailac0786.ts.net/board?channel=copium&thread=th_abcdefghijkl&at=th_abcdefghijkl-7rm4pj')).toBe('th_abcdefghijkl-7rm4pj')
    expect(messageLinked('http://127.0.0.1:47380/board?channel=copium&thread=th_abcdefghijkl')).toBe('th_abcdefghijkl')
    expect(messageLinked('@th_abcdefghijkl-7rm4pj')).toBe('th_abcdefghijkl-7rm4pj')
    expect(messageLinked('https://macbook.tailac0786.ts.net/sessions/6a9f9ff3?at=0b1c')).toBeUndefined()
    expect(messageLinked('https://macbook.tailac0786.ts.net/board?thread=th_abcdefghijkl&file=%2Fa.ts')).toBeUndefined()
    expect(messageLinked('see @th_abcdefghijkl')).toBeUndefined()
  })

  test('a quote with only its source names it, and one with words stays a quote', () => {
    expect(messageNamed('> <cite>jarvis in copium, @th_abcdefghijkl-7rm4pj</cite>')).toBe('th_abcdefghijkl-7rm4pj')
    expect(messageNamed('> can we fold it?\n> <cite>Jordan, @th_abcdefghijkl-7rm4pj</cite>')).toBeUndefined()
  })
})
