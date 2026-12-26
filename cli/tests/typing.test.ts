import { expect, test } from 'bun:test'
import { changeTyping, typistsOf } from '../src/app/lib/typing.js'
import { typistsAfter, typingLasts } from '../src/shared/typing.js'

const [diana, sam] = [{ actor: 'person+diana', name: 'Diana' }, { actor: 'person+sam', name: 'Sam' }]

test('a person types until 10 seconds pass with no key', () => {
  const first = typistsAfter([], diana, 0)
  expect(first).toEqual([{ ...diana, until: typingLasts }])
  expect(typistsAfter(first, diana, 3000)).toEqual([{ ...diana, until: 3000 + typingLasts }])
  expect(typistsAfter(first, sam, typingLasts).map((each) => each.name)).toEqual(['Sam'])
})

test("a person's post ends only their own typing", () => {
  const both = typistsAfter(typistsAfter([], sam, 0), diana, 0)
  expect(both.map((each) => each.name)).toEqual(['Diana', 'Sam'])
  expect(typistsAfter(both, { ...diana, name: null }, 1).map((each) => each.name)).toEqual(['Sam'])
})

test('the page holds who types in each thread apart', () => {
  changeTyping({ thread: 'one', ...diana })
  changeTyping({ thread: 'two', ...sam })
  changeTyping({ thread: 'one', actor: diana.actor, name: null })
  expect(typistsOf('one')).toEqual([])
  expect(typistsOf('two').map((each) => each.name)).toEqual(['Sam'])
})
