import { wholeWords } from '../src/shared/board.js'
import { describe, expect, test } from 'bun:test'
import { headingsOf, plainOf, saidAfterTitle, saidIn, titleOf, wholeOf } from '../src/app/lib/text.js'

describe('the line of a post an Activity row shows', () => {
  test('holds the words of its writer, not the ones they quote', () => {
    expect(saidIn('> get this parallel() going\n\nIt is going, and I own it.', [])).toBe('It is going, and I own it.')
  })
  test('holds no code and no tags', () => {
    expect(saidIn('## Rules <mark>Fixed</mark>\n/present holds them:\n```diff lang="md"\n+ Write about the system\n```\nPushed today.', [])).toBe('Rules Fixed /present holds them: Pushed today.')
  })
  test('holds underlined words without their signs', () => {
    expect(saidIn('Read this <u>twice</u>, un<u>believ</u>able', [])).toBe('Read this twice, unbelievable')
  })
  test('holds no picture, and a link as its words', () => {
    expect(saidIn('Five calls: ![the run](attachment:66-49) see [the design](docs/design.md)', [])).toBe('Five calls: see the design')
  })
  test('holds a callout, which is no quote', () => {
    expect(saidIn('> [!warning] Deletes the index', [])).toBe('Deletes the index')
  })
  test('holds no name of who it is sent to', () => {
    expect(saidIn('@[person+ag_a] @[person+ag_b] Ask @[person+ag_b] first', [], [{ kind: 'agent', id: 'ag_b', start: 34, end: 48, label: 'cmod' }])).toBe('Ask cmod first')
  })
  test('holds the quote of a post with nothing else', () => {
    expect(saidIn('> only this', [])).toBe('only this')
  })
  test('keeps a star typed inside a word, and drops the marks of bold, italics, and code', () => {
    expect(plainOf('what the F*CK is **this** *thing* in `main`?', [])).toBe('what the F*CK is this thing in main?')
  })
  const fiveMinutesAgo = `${new Date(Date.now() - 5 * 60_000 - 5_000).toISOString().slice(0, 19)}Z`
  test('holds a time as a relative label', () => {
    const written = `#time:${fiveMinutesAgo}`
    expect(plainOf(`since ${written}.`, [], [{ kind: 'time', id: fiveMinutesAgo, start: 6, end: 6 + written.length, label: fiveMinutesAgo }])).toBe('since 5m ago.')
  })
  test('holds a time in the title of a thread it names as a relative label', () => {
    const said = plainOf('see #th_a1', [], [{ kind: 'thread', id: 'th_a1', start: 4, end: 10, label: `Retro fix (4-hour retro #time:${fiveMinutesAgo}, finding 4` }])
    expect(said).toBe('see Retro fix (4-hour retro 5m ago, finding 4')
  })
  test('keeps the stars of two words Jordan typed in one sentence', () => {
    expect(plainOf('what the f*ck are the indicators? what the f*ck', [])).toBe('what the f*ck are the indicators? what the f*ck')
  })
  test('holds no hashtag, and no name run into the next word', () => {
    const text = '@[person+ag_a] #answer\n\nAsk @[person+ag_b]the rest'
    const references = [{ kind: 'agent', id: 'ag_b', start: 28, end: 42, label: 'cmod' }]
    expect(saidAfterTitle(text, [], references)).toBe('Ask cmod the rest')
  })
  test('keeps a hashtag that is a word of its sentence', () => {
    expect(saidIn('1\nwhat the F*CK is a #result. I want REPORTS', [])).toBe('1 what the F*CK is a #result. I want REPORTS')
    expect(titleOf('The Board labels a post that holds #proposal, #question, or #options, and none that holds #answer or #report', [])).toBe('The Board labels a post that holds #proposal, #question, or #options, and none that holds #answer or #report')
    expect(titleOf('**Proposal: you quote a part** #proposal', [])).toBe('Proposal: you quote a part')
  })
  test('holds the line right under a quote', () => {
    expect(saidIn('Source:\n> no words\n> <cite>Jordan</cite>\nProblem: it is slow', [])).toBe('Source: Problem: it is slow')
  })
  test('holds the words of a folded part', () => {
    expect(saidIn('Done.\n\n<details><summary>Evidence</summary>\n\n12 passed\n\n</details>', [])).toBe('Done. Evidence 12 passed')
  })
  test('of a long post is its start, also after a long quote', () => {
    const long = `> ${'quoted '.repeat(900)}\n\n${'said '.repeat(200)}`
    expect(saidIn(long, []).startsWith('said said')).toBe(true)
  })
  test('of a question card holds its quote, and not whom it is sent to', () => {
    expect(wholeOf('@[person] Is this the brief?\n\n> Write one page', [])).toBe('Is this the brief? Write one page')
  })
  test('holds no mark of a callout, a list, a table, or a tag', () => {
    expect(saidIn('> [!IMPORTANT]\n> `totalrecall import` shows what it brings, and the word `go` is gone', [])).toBe('totalrecall import shows what it brings, and the word go is gone')
    expect(saidIn('- [x] one\n- <icon name="check"/> two\n\n| a | b |\n| - | - |\n| c | d |', [])).toBe('one two a b c d')
    expect(plainOf('a > b, 5 * 3, and <kbd>E</kbd>', [])).toBe('a > b, 5 * 3, and E')
  })
})

describe('the title of a thread', () => {
  const references = [{ kind: 'agent', id: 'ag_j', start: 0, end: 14, label: 'jarvis' }, { kind: 'agent', id: 'ag_c', start: 17, end: 31, label: 'cmod-web-ui' }]
  test('leaves out every agent it is sent to, and what joins them', () => {
    expect(titleOf('@[person+ag_j] & @[person+ag_c]the button is slow', [], references)).toBe('the button is slow')
  })
  test('is the first line that says something', () => {
    expect(titleOf('@[person] #answer\n\n## It is **live**', [])).toBe('It is live')
  })
})

test('the headings of a file are its headings, and not the comments in its code', () => {
  expect(headingsOf('# One `a`\n```sh\n# no\n```\n## Two')).toEqual([{ level: 1, title: 'One a' }, { level: 2, title: 'Two' }])
})

test('the name of a thread the Board cut ends at a whole word, and says that more follows', () => {
  expect(wholeWords("PHP's own functions and classes run only on PHP's engine, and the native build n")).toBe("PHP's own functions and classes run only on PHP's engine, and the native build…")
  expect(wholeWords('A native build refuses an app that runs tasks at once, reads attributes, or hold')).toBe('A native build refuses an app that runs tasks at once, reads attributes, or…')
  expect(wholeWords('A PHP# web app needs the PHP engine to run')).toBe('A PHP# web app needs the PHP engine to run')
})
