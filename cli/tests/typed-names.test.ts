import { getSchema } from '@tiptap/core'
import { Document } from '@tiptap/extension-document'
import { Paragraph } from '@tiptap/extension-paragraph'
import { Text } from '@tiptap/extension-text'
import { describe, expect, test } from 'bun:test'
import { TagMark, typedIn } from '../src/app/lib/tag.js'
import { encodeMentions, partsOf } from '../src/shared/mentions.js'

const schema = getSchema([Document, Paragraph, Text, TagMark])
const sessions = [
  { id: '11111111-0', title: 'cmod', lastAt: '2', agent: 'ag_cmod' },
  { id: '22222222-0', title: 'cmod builder 1', lastAt: '2', agent: 'ag_builder' },
  { id: '33333333-0', title: 'jarvis', lastAt: '2', agent: 'ag_jarvis' },
]
const skills = new Map([['cc', []], ['cmod:build-mod', []]])
const picked = { type: 'text', text: '@jarvis', marks: [{ type: 'tag', attrs: { kind: 'agent', id: 'ag_jarvis', label: '@jarvis', written: '@[person+ag_jarvis]' } }] }

const drawn = (...lines: (string | object)[][]) => {
  const doc = schema.nodeFromJSON({ type: 'doc', content: lines.map((line) => ({ type: 'paragraph', content: line.map((part) => (typeof part === 'string' ? { type: 'text', text: part } : part)) })) })
  return typedIn(doc, (text) => partsOf(text, sessions, skills)).map(({ from, to, tag }) => [doc.textBetween(from, to), tag.id])
}

describe('a name typed without a pick', () => {
  test('is drawn as its tag once it is whole', () => {
    expect(drawn(['@jarvi'])).toEqual([])
    expect(drawn(['@jarvis'])).toEqual([['@jarvis', 'ag_jarvis']])
    expect(drawn(['@jarvis, look at /cc'])).toEqual([['@jarvis', 'ag_jarvis'], ['/cc', 'cc']])
    expect(drawn(['run /cmod:build-mod.'])).toEqual([['/cmod:build-mod', 'cmod:build-mod']])
  })

  test('is the longest name it can be', () => {
    expect(drawn(['@cmod build'])).toEqual([['@cmod', 'ag_cmod']])
    expect(drawn(['@cmod builder 1 is done'])).toEqual([['@cmod builder 1', 'ag_builder']])
  })

  test('is found on every line, beside a picked tag, and never inside one', () => {
    expect(drawn([picked, ' and @cmod'], [], ['ask @jarvis'])).toEqual([['@cmod', 'ag_cmod'], ['@jarvis', 'ag_jarvis']])
  })

  test('is none in code, in an address, or in a path', () => {
    expect(drawn(['`@jarvis` me@jarvis src/cc /cc/x'])).toEqual([])
    expect(drawn(['```'], ['@jarvis /cc'], ['```'])).toEqual([])
  })

  test('is what the post tags', () => {
    const text = '@cmod builder 1, @jarvisx and @jarvis'
    expect(encodeMentions(text, sessions)).toBe('@[person+ag_builder], @jarvisx and @[person+ag_jarvis]')
    expect(drawn([text]).map(([, id]) => id)).toEqual(['ag_builder', 'ag_jarvis'])
  })
})
