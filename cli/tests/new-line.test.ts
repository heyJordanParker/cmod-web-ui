import { describe, expect, test } from 'bun:test'
import type { Element, Root, RootContent } from 'hast'
import { plainOf, treeOf } from '../src/app/lib/text.js'

const tagsIn = (nodes: readonly (Root | RootContent)[]): string[] =>
  nodes.flatMap((node) => ('children' in node ? [...(node.type === 'element' ? [(node as Element).tagName] : []), ...tagsIn(node.children)] : []))

const sent = '**Agents follow threads nobody chose for them.**\n**WHICH WORK & WHICH AGENTS**'

describe('a new line a person typed', () => {
  test('stands as a line break in the post', () => {
    expect(tagsIn([treeOf(sent)])).toEqual(['p', 'strong', 'br', 'strong'])
  })
  test('stands as a line break in plain text too', () => {
    expect(tagsIn([treeOf('first line\nsecond line')])).toEqual(['p', 'br'])
  })
  test('keeps a space between the two lines in plain words', () => {
    expect(plainOf(sent, [])).toBe('Agents follow threads nobody chose for them. WHICH WORK & WHICH AGENTS')
  })
})
