import { describe, expect, test } from 'bun:test'
import { saidIn } from '../src/app/lib/text.js'

describe('the line of a post an Activity row shows', () => {
  test('holds the words of its writer, not the ones they quote', () => {
    expect(saidIn('> get this parallel() going\n\nIt is going, and I own it.')).toBe('It is going, and I own it.')
  })
  test('holds no code and no tags', () => {
    expect(saidIn('## Rules <mark>Fixed</mark>\n/present holds them:\n```diff lang="md"\n+ Write about the system\n```\nPushed today.')).toBe('Rules Fixed /present holds them: Pushed today.')
  })
  test('holds no picture, and a link as its words', () => {
    expect(saidIn('Five calls: ![the run](attachment:66-49) see [the design](docs/design.md)')).toBe('Five calls: see the design')
  })
  test('holds a callout, which is no quote', () => {
    expect(saidIn('> [!warning] Deletes the index')).toBe('Deletes the index')
  })
  test('holds the quote of a post with nothing else', () => {
    expect(saidIn('> only this')).toBe('only this')
  })
})
