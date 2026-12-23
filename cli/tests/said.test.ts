import { describe, expect, test } from 'bun:test'
import { chipTitle, withLabels } from '../src/shared/mentions.js'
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
  test('holds no hashtag of a label', () => {
    expect(saidIn('#answer #report It is live. #proposal')).toBe('It is live.')
  })
  test('starts at the words after the tags, joined or not', () => {
    const text = '@[person+a] & @[person+b]the button is wrong'
    const at = (id: string, label: string) => ({ kind: 'agent', id, start: text.indexOf(`@[person+${id}]`), end: text.indexOf(`@[person+${id}]`) + 11, label })
    expect(chipTitle(withLabels(text, [at('a', 'jarvis'), at('b', 'cmod-web-ui')]))).toBe('the button is wrong')
  })
  const fiveMinutesAgo = `${new Date(Date.now() - 5 * 60_000 - 5_000).toISOString().slice(0, 19)}Z`
  test('holds a time as a relative label', () => {
    const written = `#time:${fiveMinutesAgo}`
    expect(withLabels(`since ${written}.`, [{ kind: 'time', id: fiveMinutesAgo, start: 6, end: 6 + written.length, label: fiveMinutesAgo }])).toBe('since 5m ago.')
  })
  test('holds a time in the title of a thread it names as a relative label', () => {
    const said = withLabels('see #th_a1', [{ kind: 'thread', id: 'th_a1', start: 4, end: 10, label: `Retro fix (4-hour retro #time:${fiveMinutesAgo}, finding 4` }])
    expect(said).toBe('see #Retro fix (4-hour retro 5m ago, finding 4')
  })
})
