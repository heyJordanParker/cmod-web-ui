import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { FileIndex } from '../src/server/file-index.js'
import { filesHolding, readChanged } from '../src/server/file-search.js'

let root: string
let index: FileIndex

const files = new Set<string>()

const write = async (written: Readonly<Record<string, string | null>>) => {
  for (const [file, text] of Object.entries(written)) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    if (text === null) {
      rmSync(join(root, file))
      files.delete(file)
    } else {
      writeFileSync(join(root, file), text)
      files.add(file)
    }
  }
  await readChanged(index, [{ root, files: [...files] }])
}

const any = { isCase: false, isWord: false, within: '', without: '' }

const found = async (text: string, narrowed: Partial<typeof any> = {}) =>
  (await filesHolding(index, { ...any, text, ...narrowed }, 0)).groups.map(({ path, lines }) => `${path.slice(root.length + 1)}:${lines.map(({ line }) => line).join(',')}`)

beforeEach(async () => {
  files.clear()
  root = join(mkdtempSync(join(tmpdir(), 'files-')), 'shop')
  mkdirSync(root)
  index = new FileIndex(join(dirname(root), 'files.sqlite'))
  await write({ 'src/till.ts': 'const price = 1\nexport const filePreview = price\n', 'src/b/order.ts': '// the price of an order\n', 'notes.md': 'An ai-slop-lint run\nbreadguy wrote it\n' })
})

afterEach(() => index.close())

test('a word gives each file that holds it, by folder and name, with its lines', async () => {
  expect(await found('price')).toEqual(['src/b/order.ts:1', 'src/till.ts:1,2'])
})

test('letters inside a longer word find it', async () => {
  expect(await found('review')).toEqual(['src/till.ts:2'])
})

test('words joined by a sign find each other', async () => {
  expect(await found('slop lint')).toEqual(['notes.md:1'])
})

test('a typo finds the word, and says which', async () => {
  expect(await found('breadgy')).toEqual(['notes.md:2'])
  expect((await filesHolding(index, { ...any, text: 'breadgy' }, 0)).near).toEqual(['breadguy'])
})

test('a pattern, a folder, and a project narrow the files', async () => {
  expect(await found('price', { within: '*.ts', without: 'src/b' })).toEqual(['src/till.ts:1,2'])
  expect(await found('price', { within: 'shop' })).toHaveLength(2)
  expect(await found('price', { within: 'dent' })).toEqual([])
})

test('a changed file and a deleted one count as they are now', async () => {
  await write({ 'src/till.ts': 'const total = 12345\n', 'notes.md': null })
  expect(await found('total')).toEqual(['src/till.ts:1'])
  expect(await found('filePreview')).toEqual([])
  expect(await found('breadguy')).toEqual([])
})

test('a list goes on from where a page ended', async () => {
  await write(Object.fromEntries(Array.from({ length: 30 }, (_, each) => [`many/${String(each).padStart(2, '0')}.txt`, 'a coupon'])))
  const first = await filesHolding(index, { ...any, text: 'coupon' }, 0)
  expect([first.groups.length, first.count, first.next]).toEqual([20, 30, '20'])
  const second = await filesHolding(index, { ...any, text: 'coupon' }, Number(first.next))
  expect([second.groups.length, second.next]).toEqual([10, null])
})
