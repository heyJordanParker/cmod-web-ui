import { describe, expect, test } from 'bun:test'
import { plainOf } from '../src/app/lib/text.js'
import { linkReferences, refOf } from '../src/shared/mentions.js'

const text = '@[person] Your question is in the thread'
const references = [{ kind: 'person', id: 'person', start: 0, end: 9, label: 'Ada' }]

describe('a mention of a person', () => {
  test('is a reference of its own kind, named as the Board names them', () => {
    const linked = linkReferences(text, references)
    expect(linked).toBe('[Ada](#ref/person/person/Ada) Your question is in the thread')
    expect(refOf('#ref/person/person/Ada')).toEqual({ kind: 'person', id: 'person', label: 'Ada' })
  })

  test('reads as their name in plain text', () => {
    expect(plainOf(text, [], references)).toBe('@Ada Your question is in the thread')
  })

  test('stays as typed when the Board returns no reference for it', () => {
    expect(linkReferences(text, [])).toBe(text)
    expect(plainOf(text, [], [])).toBe(text)
  })
})
