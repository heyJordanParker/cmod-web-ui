import { $ } from 'bun'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFileHere } from '../src/server/files.js'
import { firstHolding, linkedFile, type FileAnswer } from '../src/shared/files.js'

let folder = ''
let checkout = ''

beforeAll(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'cmod-web-ui-files-')))
  checkout = join(folder, 'shop')
  await mkdir(join(checkout, 'docs'), { recursive: true })
  await $`git init -q ${checkout}`.quiet()
  await writeFile(join(checkout, '.gitignore'), '.env\ndocs/draft.md\n')
  await writeFile(join(checkout, '.env'), 'KEY=1\n')
  await writeFile(join(checkout, 'docs', 'plan.md'), '# Plan\n')
  await writeFile(join(checkout, 'docs', 'draft.md'), '# Draft\n')
  await writeFile(join(checkout, 'cart.ts'), 'export const cart = []\n')
  await writeFile(join(folder, 'outside.md'), '# Outside\n')
  await symlink(join(folder, 'outside.md'), join(checkout, 'docs', 'escape.md'))
})

afterAll(() => rm(folder, { recursive: true }))

const read = async (path: string) => {
  const answer = await readFileHere(join(checkout, path))
  return 'file' in answer ? answer.file.text : answer.problem
}

describe('a file opens beside its thread', () => {
  test('a Markdown file and a code file of a checkout open, with the place they are in', async () => {
    expect(await read('docs/plan.md')).toBe('# Plan\n')
    expect(await read('cart.ts')).toBe('export const cart = []\n')
    const plan = await readFileHere(join(checkout, 'docs/plan.md'))
    expect('file' in plan && plan.file.place).toBe('shop/docs')
  })

  test('a Markdown file git ignores opens, and an ignored .env never does', async () => {
    expect(await read('docs/draft.md')).toBe('# Draft\n')
    expect(await read('.env')).toBe('Git ignores .env, and an ignored file opens here only when it is Markdown.')
  })

  test('nothing outside a checkout opens, a symlink to it included, nor git\'s own files', async () => {
    expect(await read('../outside.md')).toBe('outside.md is outside a git checkout, so it does not open here.')
    expect(await read('docs/escape.md')).toBe('outside.md is outside a git checkout, so it does not open here.')
    expect(await read('.git/config')).toBe('config is outside a git checkout, so it does not open here.')
  })

  test('a folder and a missing file say so', async () => {
    expect(await read('docs')).toBe('docs is a folder.')
    expect(await readFileHere('/nowhere/plan.md')).toEqual({ problem: '/nowhere/plan.md does not exist.', isMissing: true })
  })
})

describe('the link that opens it', () => {
  test('is a whole path, with its line left out', () => {
    expect(linkedFile('/Users/ada/shop/docs/plan.md')).toBe('/Users/ada/shop/docs/plan.md')
    expect(linkedFile('~/shop/cart.ts:12')).toBe('~/shop/cart.ts')
    expect(linkedFile('/home/ada/my%20shop/plan.md#goal')).toBe('/home/ada/my shop/plan.md')
  })

  test('is a path beside the open file, and never a page of the app or the web', () => {
    expect(linkedFile('../cart.ts', '/Users/ada/shop/docs/plan.md')).toBe('/Users/ada/shop/cart.ts')
    expect(linkedFile('../cart.ts')).toBeUndefined()
    expect(linkedFile('/board?channel=dent')).toBeUndefined()
    expect(linkedFile('https://example.com/a.md', '/Users/ada/shop/docs/plan.md')).toBeUndefined()
    expect(linkedFile('#goal', '/Users/ada/shop/docs/plan.md')).toBeUndefined()
  })
})

describe('the machine that holds it', () => {
  const missing: FileAnswer = { problem: 'missing', isMissing: true }
  const file = { path: '/p.md', name: 'p.md', place: 'shop', text: '', changedAt: '2026-12-22T00:00:00.000Z' }
  const machine = (name: string, answer: FileAnswer | Error) => ({ name, read: () => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)) })

  test('is the first one that has the file', async () => {
    expect(await firstHolding([machine('laptop', missing), machine('studio', { file }), machine('server', { file })])).toEqual({ file, machine: 'studio' })
  })

  test('is named when it did not answer, and every one is named when none has the file', async () => {
    expect(await firstHolding([machine('laptop', missing), machine('studio', new Error('timed out'))])).toEqual({ problem: 'The file is not on laptop. studio did not answer: timed out', isMissing: false })
    expect(await firstHolding([machine('laptop', missing), machine('studio', missing)])).toEqual({ problem: 'The file is not on laptop or studio.', isMissing: true })
  })
})
