import { describe, expect, test } from 'bun:test'
import { hashtagsOf, labelChanges, linkHashtags } from '../src/shared/labels.js'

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
