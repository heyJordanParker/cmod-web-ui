import { expect, test } from 'bun:test'
import { treeOf } from '../src/app/lib/text.js'

test('each block of a text says which lines of the text as written it is drawn from, also under a quote', () => {
  const lines = JSON.stringify(treeOf('# Thread\n\n<b>one</b>\ntwo\n\n| a |\n| - |\n| b |\n\n> Jordan said it\nand I built it')).match(/"dataLines":"[^"]+"/g)
  expect(lines).toEqual(['"dataLines":"1-1"', '"dataLines":"3-4"', '"dataLines":"6-6"', '"dataLines":"8-8"', '"dataLines":"10-10"', '"dataLines":"10-10"', '"dataLines":"11-11"'])
})
