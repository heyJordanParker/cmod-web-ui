import { describe, expect, test } from 'bun:test'
import { answersOf, withoutAnswers } from '../src/shared/answers.js'

const agent = { by: { actor: 'person+ag_1' }, labels: {} as Record<string, string> }
const post = (text: string, labels: Record<string, string> = {}) => ({ ...agent, labels, text })

describe('the answers a post offers', () => {
  const asks = post('Ship it?\n\n**Replies**\n1. Yes, ship it (recommended)\n   It takes a minute.\n2. No, leave `>` as typed\n\n<details>more</details>', { proposal: 'hashtag' })

  test('are the items under Replies, with the recommended one marked and the line under an item as its explanation', () => {
    expect(answersOf(asks)).toEqual([
      { text: 'Yes, ship it', line: 'It takes a minute.', isRecommended: true },
      { text: 'No, leave `>` as typed', line: '', isRecommended: false },
    ])
  })

  test('leave the post while the list holds them', () => {
    expect(withoutAnswers(asks.text)).toBe('Ship it?\n\n\n<details>more</details>')
  })

  test('are Approve on a Proposal that writes none', () => {
    const proposal = post('#proposal Ship it?', { proposal: 'hashtag' })
    expect(answersOf(proposal)).toEqual([{ text: 'Approve', line: '', isRecommended: false }])
    expect(withoutAnswers(proposal.text)).toBe(proposal.text)
  })

  test('leave out an item with a part to fill in, which the post keeps', () => {
    const { text, labels, by } = post('**Replies**\n1. Yes\n2. Change <what looks wrong>', { proposal: 'hashtag' })
    expect(answersOf({ text, labels, by }).map((each) => each.text)).toEqual(['Yes'])
    expect(withoutAnswers(text)).toBe('**Replies**\n2. Change <what looks wrong>\n')
  })

  test('are none inside a code block, in a plain post, and in a post of the person', () => {
    const shown = '```\n**Replies**\n1. Yes\n```\nThat is the form.'
    expect(answersOf(post(shown))).toEqual([])
    expect(withoutAnswers(shown)).toBe(shown)
    expect(answersOf(post('Which address?'))).toEqual([])
    expect(answersOf({ ...asks, by: { actor: 'person' } })).toEqual([])
  })
})
