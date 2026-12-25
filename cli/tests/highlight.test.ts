import { preloadHighlighter } from '@pierre/diffs'
import { expect, test } from 'bun:test'
import { highlight } from '../src/app/lib/highlight.js'
import { filesOf } from '../src/shared/fence-diff.js'

const colorsOf = (html: string) => new Set(html.match(/color:#[0-9A-F]{6}/gi) ?? [])

const money = 'namespace App.Billing;\n\n// never below zero\nclass Money {\n  public string name = "a";\n}'

test('PHP# code draws in its colors', async () => {
  const html = await highlight(money, 'sharp')
  expect(html).toMatch(/<span style="color:#FF7B72">\s*namespace<\/span>/)
  expect(colorsOf(html).size).toBeGreaterThan(3)
})

test('other languages keep theirs, and an unknown one is refused', async () => {
  expect(await highlight('const a = 1', 'ts')).toMatch(/<span style="color:#FF7B72">const<\/span>/)
  expect(highlight('a', 'no-such-language')).rejects.toThrow('no-such-language has no grammar')
})

test('code keeps its colors on a computer too busy to compile the grammar in time', async () => {
  const now = Date.now
  let slow = now()
  Date.now = () => (slow += 600)
  try {
    expect(await highlight('let total = 2', 'ts')).toMatch(/<span style="color:#FF7B72">let<\/span>/)
  } finally {
    Date.now = now
  }
})

test('a diff of a .sharp file finds the grammar', async () => {
  const file = filesOf('+class Money {}', { title: 'app/Money.sharp' })[0]
  expect(file?.name).toBe('app/Money.sharp')
  await preloadHighlighter({ themes: ['github-dark-default'], langs: ['sharp'] })
})
