import { Schema } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'
import { describe, expect, test } from 'bun:test'
import { freeEdited, type TagAttrs } from '../src/app/lib/tag.js'
import { endOfName, typedAt } from '../src/shared/typed.js'

const names = ['jarvis', 'mod orchestrator', 'cmod']
const isNamed = (query: string) => names.some((name) => name.startsWith(query.toLowerCase()))
const at = (text: string, trigger: '@' | '/' = '@') => {
  const [before = '', after = ''] = text.split('|')
  const typed = typedAt(before, after, trigger, isNamed, isNamed)
  return typed === undefined ? undefined : { over: (before + after).slice(before.length + typed.start, before.length + typed.end), query: typed.query }
}

describe('the name around the caret', () => {
  test('the caret inside a typed name takes the whole name', () => {
    expect(at('hi @ja|r')).toEqual({ over: '@jar', query: 'jar' })
    expect(at('hi @ja|r, look')).toEqual({ over: '@jar', query: 'jar' })
  })
  test('a letter deleted inside a name searches what stands before the caret, and takes the whole word', () => expect(at('@jar|is ok')).toEqual({ over: '@jaris', query: 'jar' }))
  test('@ typed against a word leaves the word', () => expect(at('@|look')).toEqual({ over: '@', query: '' }))
  test('a name with a space stays open while a name starts that way', () => {
    expect(at('@mod orch|')).toEqual({ over: '@mod orch', query: 'mod orch' })
    expect(at('@jarvi look|')).toBeUndefined()
  })
  test('a comma or an address closes it', () => {
    expect(at('@jar,|')).toBeUndefined()
    expect(at('me@jar|')).toBeUndefined()
    expect(at('cli/src|', '/')).toBeUndefined()
  })
})

test('the end of a name left after the caret belongs to it', () => {
  expect(endOfName('The web app is slow', 'app is slow now')).toBe(11)
  expect(endOfName('@jarvis', ' and more')).toBe(0)
})

const schema = new Schema({ nodes: { doc: { content: 'text*' }, text: {} }, marks: { tag: { attrs: { kind: {}, id: {}, label: {}, written: {} }, inclusive: false } } })
const left = (kind: TagAttrs['kind'], label: string, text: string) => {
  const state = EditorState.create({ doc: schema.node('doc', null, [schema.text(text, [schema.mark('tag', { kind, id: 'x', label, written: 'w' })])]) })
  const doc = freeEdited(state)?.doc ?? state.doc
  return doc.children.map((node) => (node.marks.length > 0 ? `[${node.text}]` : node.text)).join('')
}

describe('a tag after an edit', () => {
  test('a whole tag stays, and text typed against it is plain', () => {
    expect(left('agent', '@jarvis', '@jarvis')).toBe('[@jarvis]')
    expect(left('agent', '@jarvis', '@jarvis,')).toBe('[@jarvis],')
  })
  test('a deleted letter makes it plain text that opens the list', () => {
    expect(left('agent', '@jarvis', '@jarvi')).toBe('@jarvi')
    expect(left('channel', '@cmod', '@cmo')).toBe('@cmo')
    expect(left('project', '@anyhost', '@anyhos')).toBe('@anyhos')
  })
  test('a deleted first letter leaves the rest as it is', () => expect(left('channel', '@cmod', 'cmod')).toBe('cmod'))
})
