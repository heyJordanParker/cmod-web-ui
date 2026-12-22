import { describe, expect, test } from 'bun:test'
import { withLabels } from '../src/shared/mentions.js'
import { inOneLine, saidIn } from '../src/app/lib/text.js'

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
  test('keeps a star typed inside a word, and drops the marks of bold, italics, and code', () => {
    expect(inOneLine('what the F*CK is **this** *thing* in `main`?')).toBe('what the F*CK is this thing in main?')
  })
  test('holds a time as the reader\'s clock shows it', () => {
    const at = new Date('2026-12-22T16:07Z')
    const said = withLabels('since #time:2026-12-22T16:07Z.', [{ kind: 'time', id: '2026-12-22T16:07Z', start: 6, end: 29, label: '2026-12-22T16:07Z' }])
    expect(said).toContain(`${String(at.getHours()).padStart(2, '0')}:07.`)
    expect(said).not.toContain('Z')
  })
  test('holds a time in the title of a thread it names as the reader\'s clock shows it', () => {
    const at = new Date('2026-12-21T00:57Z')
    const said = withLabels('see #th_a1', [{ kind: 'thread', id: 'th_a1', start: 4, end: 10, label: 'Retro fix (4-hour retro #time:2026-12-21T00:57Z, finding 4' }])
    expect(said).toContain(`${String(at.getHours()).padStart(2, '0')}:57, finding 4`)
    expect(said).not.toContain('#time')
  })
})
