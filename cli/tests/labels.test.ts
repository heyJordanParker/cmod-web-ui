import { describe, expect, test } from 'bun:test'
import { hashtagChoices, hashtagsOf, labelChanges, labelDefinitions, labelOf, labelsByWord, linkHashtags } from '../src/shared/labels.js'
import { partsOf } from '../src/shared/mentions.js'

describe('a #proposal hashtag labels its message', () => {
  test('finds a defined hashtag in prose, and none in code, ids, or reference forms', () => {
    expect(hashtagsOf('Ship the ideas channel as an ordinary #proposal.')).toEqual(['proposal'])
    expect(hashtagsOf('#Proposal first')).toEqual(['proposal'])
    expect(hashtagsOf('`#proposal` and\n```\n#proposal\n```')).toEqual([])
    expect(hashtagsOf('#th_proposal, #channel:proposal, page#proposal, #proposals, #123')).toEqual([])
    expect(hashtagsOf('#cmod-web-ui is a channel, not a label')).toEqual([])
  })

  test('sets the label a new hashtag brings, and unsets one whose hashtag left the text', () => {
    expect(labelChanges('a #proposal', { stage: 'review' })).toEqual({ set: { proposal: 'hashtag' }, unset: [] })
    expect(labelChanges('a #proposal', { proposal: 'hashtag' })).toEqual({ set: {}, unset: [] })
    expect(labelChanges('no longer one', { proposal: 'hashtag', stage: 'review' })).toEqual({ set: {}, unset: ['proposal'] })
    expect(labelChanges('no longer one', { proposal: 'set by hand' })).toEqual({ set: {}, unset: [] })
  })

  test('draws the hashtag as a link the app opens as a filter, leaving reference links alone', () => {
    expect(linkHashtags('an ordinary #proposal here')).toBe('an ordinary [#proposal](#label/proposal) here')
    expect(linkHashtags('[#cmod-web-ui](#ref/channel/cmod-web-ui) and `#proposal`')).toBe('[#cmod-web-ui](#ref/channel/cmod-web-ui) and `#proposal`')
  })
})

describe('the list a # opens', () => {
  const words = (query: string, picks = {}) => hashtagChoices(query, picks).map((choice) => choice.written)
  test('holds every hashtag, narrowed as the person types', () => {
    expect(words('')).toEqual(['#proposal', '#options', '#question', '#answer', '#report'])
    expect(words('pro')).toEqual(['#proposal'])
    expect(words('123')).toEqual([])
  })
  test('puts what the person picks most and latest first', () => {
    expect(words('', { 'label:answer': Date.now() })[0]).toBe('#answer')
  })
})

test('a typed hashtag is a chip in a message to the Board, and text in a prompt to a session', () => {
  const chips = (text: string, labels?: typeof labelsByWord) => partsOf(text, [], undefined, labels).flatMap((part) => (part.tag === undefined ? [] : [part.text]))
  expect(chips('a #proposal, #123, #other and `#answer`', labelsByWord)).toEqual(['#proposal'])
  expect(chips('a #proposal')).toEqual([])
})

test('finished work is a Report, in a post that still says #result too', () => {
  expect(labelDefinitions['report']?.name).toBe('Report')
  expect(labelDefinitions['result']?.name).toBe('Report')
})

describe('what a post is', () => {
  const agentPost = (text: string, labels = {}) => labelOf({ text, labels })
  test('is what the Board labeled it, or an Answer or a Report by its own hashtag', () => {
    expect(agentPost('Which one? #question', { question: 'hashtag' })).toBe('question')
    expect(agentPost('@[person] #answer\n\nIt is live.')).toBe('answer')
    expect(agentPost('@[person] #report\n\nIt is live.')).toBe('report')
  })
  test('is not a hashtag it quotes, and asks nothing the Board does not know of', () => {
    expect(agentPost('> what is a #result\n\nIt is a report.')).toBeNull()
    expect(agentPost('the word #proposal')).toBeNull()
  })
})
