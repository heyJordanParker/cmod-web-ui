import { Schema } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'
import { describe, expect, test } from 'bun:test'
import { freeEdited, keepOwnLetters, ownLetters, type TagAttrs } from '../src/app/lib/tag.js'
import { restOfName, typedAt } from '../src/shared/typed.js'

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
  test('typed against another word, it is what stands before the caret alone', () => expect(at('@jar|is ok')).toEqual({ over: '@jar', query: 'jar' }))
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

describe('a pick', () => {
  const picked = (text: string, label: string) => {
    const [before = '', after = ''] = text.split('|')
    const start = before.lastIndexOf('@')
    return `${before.slice(0, start)}[${label}]${after.slice(restOfName(label, before.slice(start + 1), after))}`
  }
  test('keeps every word behind the caret', () => {
    expect(picked('Ask @jar|is this right?', '@jarvis')).toBe('Ask [@jarvis]is this right?')
    expect(picked('Ask @|is this right?', '@jarvis')).toBe('Ask [@jarvis]is this right?')
    expect(picked('Ask @proj|review it.', '@project-manager')).toBe('Ask [@project-manager]review it.')
    expect(picked('Ask @|design it.', '@designer')).toBe('Ask [@designer]design it.')
    expect(picked('Ask @|to do it', '@dent')).toBe('Ask [@dent]to do it')
    expect(picked('Ask @the| app is slow today', '@the web app is slow')).toBe('Ask [@the web app is slow] app is slow today')
  })
  test('takes the letters of its own name behind the caret', () => {
    expect(picked('hi @ja|r, look', '@jarvis')).toBe('hi [@jarvis], look')
    expect(picked('hi @jar|vis, look', '@jarvis')).toBe('hi [@jarvis], look')
    expect(picked('hi @|Jarvis', '@jarvis')).toBe('hi [@jarvis]')
    expect(picked('@mod| orchestrator is ok', '@mod orchestrator')).toBe('[@mod orchestrator] is ok')
  })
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
  test('knows which letters are its own, and none typed behind them', () => {
    const tag = schema.text('@jarvis', [schema.mark('tag', { kind: 'agent', id: 'x', label: '@jarvis', written: 'w' })])
    let state = EditorState.create({ doc: schema.node('doc', null, [schema.text('ask '), tag, schema.text('now')]), plugins: [keepOwnLetters] })
    const own = () => {
      const { from, to } = ownLetters.getState(state)!
      return state.doc.textBetween(from, to)
    }
    state = state.apply(state.tr.delete(8, 9))
    state = state.apply(freeEdited(state)!)
    expect(own()).toBe('@jaris')
    state = state.apply(state.tr.insertText(' ', 10))
    expect(own()).toBe('@jaris')
    state = state.apply(state.tr.insertText('v', 8))
    expect(own()).toBe('@jarvis')
  })
  test('typed in front of a word, a name holds none of that word', () => {
    let state = EditorState.create({ doc: schema.node('doc', null, [schema.text('ask is this')]), plugins: [keepOwnLetters] })
    for (const [at, letter] of [...'@jarv'].entries()) state = state.apply(state.tr.insertText(letter, 4 + at))
    const { from, to } = ownLetters.getState(state)!
    expect(state.doc.textBetween(from, to)).toBe('@jarv')
  })
  test('a deleted first letter leaves the rest as it is', () => expect(left('channel', '@cmod', 'cmod')).toBe('cmod'))
})
