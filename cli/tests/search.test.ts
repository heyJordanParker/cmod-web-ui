import { describe, expect, test } from 'bun:test'
import { filesNamed, namedFile } from '../src/shared/file-names.js'
import { cutTo, lineHolding, postHolding } from '../src/shared/held-words.js'
import { ranked, searched } from '../src/shared/known.js'

const post = (id: string, createdAt: string, text: string) => ({ id, createdAt, text, deleted: false })

const thread = [
  post('th_1', '2026-12-25T10:00:00Z', 'What lints our posts?\n\nIs https://github.com/0xBreadguy/ai-slop-lint still in use?'),
  post('th_1-a', '2026-12-25T11:00:00Z', 'Yes, every agent runs the slop check.'),
  post('th_1-b', '2026-12-25T12:00:00Z', 'The lint has 40 rules.'),
]

const files = ['cli/src/app/components/command-menu.tsx', 'cli/src/app/components/context-menu.tsx', 'docs/command-menu/notes.md', 'cli/src/app/router.tsx'].map((inside) => namedFile('/work/cmod-web-ui', inside))

describe('a search', () => {
  test('opens a thread at the post that holds the address, with its line', () => {
    expect(postHolding(thread, 'github.com/0xBreadguy/ai-slop-lint')).toEqual({ post: 'th_1', line: 'Is https://github.com/0xBreadguy/ai-slop-lint still in use?' })
  })

  test('opens the post that holds the word cmod found for one with a typo', () => {
    expect(postHolding(thread, 'breadgy', ['breadguy'])?.post).toBe('th_1')
  })

  test('opens the newest post among those that hold as much', () => {
    expect(postHolding(thread, 'lint')?.post).toBe('th_1-b')
  })

  test('shows the line with most of the words, cut to start shortly before them', () => {
    expect(lineHolding('A pool.\nThe pool has a pace.', 'pace pool')).toBe('The pool has a pace.')
    const { text, places } = cutTo('Every agent of every project on this computer reads the pool before it starts', 'pool')
    expect(text.startsWith('…')).toBe(true)
    expect(places.map(([start, end]) => text.slice(start, end))).toEqual(['pool'])
  })
})

describe('a file is found', () => {
  const names = (query: string) => filesNamed(files, query).map(({ folder, name }) => `${folder}/${name}`)

  test('by its name, and by its folder only once a part of the path is typed', () => {
    expect(names('command-menu')).toEqual(['cmod-web-ui/cli/src/app/components/command-menu.tsx'])
    expect(names('command-menu/')).toEqual(['cmod-web-ui/docs/command-menu/notes.md'])
  })

  test('by a part of its path and by words apart', () => {
    expect(names('app/router')).toEqual(['cmod-web-ui/cli/src/app/router.tsx'])
    expect(names('menu context')).toEqual(['cmod-web-ui/cli/src/app/components/context-menu.tsx'])
  })

  test('with a letter left out', () => {
    expect(names('comand')).toEqual(['cmod-web-ui/cli/src/app/components/command-menu.tsx'])
  })
})

describe('a name with a typo', () => {
  const found = (query: string, names: readonly string[]) => ranked(query, searched(names, (name) => name), () => 0)

  test('is found with a letter wrong, left out, or swapped', () => {
    for (const typed of ['infinitu', 'infinty', 'infintiy']) expect(found(typed, ['infinity', 'dent'])).toEqual(['infinity'])
  })

  test('never stands beside a name that has the letters', () => {
    expect(found('dent', ['dental', 'dint'])).toEqual(['dental'])
  })

  test('needs four letters', () => {
    expect(found('det', ['dent'])).toEqual([])
  })
})
