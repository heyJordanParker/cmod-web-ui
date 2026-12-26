import { expect, test } from 'bun:test'
import { lineDrawn, treeOf, withoutFrontMatter, withQuotesEnded } from '../src/app/lib/text.js'

const file = ['---', 'name: ux', '---', '# Thread', '', '> Jordan said it', 'and I built it', '', '- one', '- two'].join('\n')

const drawn = (line: number) => withQuotesEnded(withoutFrontMatter(file)).split('\n')[lineDrawn(file, line) - 1]

test('a line of a file is found in the text drawn from it, under its front matter and its quotes', () => {
  expect([4, 6, 7, 9, 10].map(drawn)).toEqual(['# Thread', '> Jordan said it', 'and I built it', '- one', '- two'])
})

test('each block of a text says which lines it is drawn from', () => {
  const lines = JSON.stringify(treeOf('# Thread\n\n<b>one</b>\ntwo\n\n| a |\n| - |\n| b |')).match(/"dataLines":"[^"]+"/g)
  expect(lines).toEqual(['"dataLines":"1-1"', '"dataLines":"3-4"', '"dataLines":"6-6"', '"dataLines":"8-8"'])
})
