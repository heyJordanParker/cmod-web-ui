import { $ } from 'bun'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { changesHere, diffHere, readFileHere, treeHere } from '../src/server/files.js'
import { firstHolding, linkedCommit, linkedFile, type FileAnswer, type OpenFile } from '../src/shared/files.js'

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
  return 'problem' in answer ? answer.problem : answer.file.kind === 'text' ? answer.file.text : answer.file.kind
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

  test('a folder opens at its place in the checkout, and a missing file says so', async () => {
    const docs = await readFileHere(join(checkout, 'docs'))
    expect('file' in docs && [docs.file.kind, docs.file.root, docs.file.inside]).toEqual(['folder', checkout, 'docs'])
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
  const file: OpenFile = { kind: 'text', path: '/p.md', name: 'p.md', place: 'shop', root: '/', inside: 'p.md', text: '', changedAt: '2026-12-22T00:00:00.000Z' }
  const machine = (name: string, answer: FileAnswer | Error) => ({ id: name, name, read: () => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)) })

  test('is the first one that has the file', async () => {
    expect(await firstHolding([machine('laptop', missing), machine('studio', { file }), machine('server', { file })])).toEqual({ file, machine: 'studio', on: 'studio' })
  })

  test('is named when it did not answer, and every one is named when none has the file', async () => {
    expect(await firstHolding([machine('laptop', missing), machine('studio', new Error('timed out'))])).toEqual({ problem: 'The file is not on laptop. studio did not answer: timed out', isMissing: false })
    expect(await firstHolding([machine('laptop', missing), machine('studio', missing)])).toEqual({ problem: 'The file is not on laptop or studio.', isMissing: true })
  })
})

describe('what changed in a checkout', () => {
  const opened = { id: 'th_abc123', since: '2020-01-01T00:00:00Z' }
  let shop = ''
  const names = (patch: string) => [...patch.matchAll(/^diff --git a\/.* b\/(.*)$/gm)].map((found) => found[1])
  const commit = (message: string) => $`git -C ${shop} -c user.name=Diana -c user.email=diana@example.com commit -qam ${message}`.quiet()

  beforeAll(async () => {
    shop = join(folder, 'orders')
    await $`git init -q -b main ${shop}`.quiet()
    await writeFile(join(shop, 'cart.ts'), 'const cart = []\n')
    await writeFile(join(shop, 'price.ts'), 'const price = 1\n')
    await $`git -C ${shop} add .`.quiet()
    await commit('feat: a shop')
    await writeFile(join(shop, 'price.ts'), 'const price = 2\n')
    await commit('fix: the right price\n\nPart of @th_abc123')
    await writeFile(join(shop, 'cart.ts'), 'const cart = [1]\n')
    await commit('fix: another agent fills the cart\n\nPart of @th_other9')
    await writeFile(join(shop, 'new file.ts'), 'const fresh = true\n')
  })

  test('a thread shows the commits that name it, and no other agent\'s', async () => {
    const { parts } = await diffHere(shop, 'thread', opened)
    expect(parts.map((part) => [part.commit?.title, names(part.patch)])).toEqual([['fix: the right price', ['price.ts']]])
  })

  test('the commits offered for a file are the ones that changed it', async () => {
    const { commits, thread, isUncommitted } = await changesHere(shop, 'cart.ts', opened)
    expect(commits.map(({ title }) => title)).toEqual(['fix: another agent fills the cart', 'feat: a shop'])
    expect(thread.map(({ title }) => title)).toEqual(['fix: the right price'])
    expect(isUncommitted).toBe(false)
  })

  test('uncommitted files hold a new one, and the checkout stays as it was', async () => {
    const before = await $`git -C ${shop} status --porcelain`.text()
    const { parts } = await diffHere(shop, 'uncommitted')
    expect(parts.map((part) => names(part.patch))).toEqual([['new file.ts']])
    expect(parts[0]?.patch).toContain('+const fresh = true')
    expect(await $`git -C ${shop} status --porcelain`.text()).toBe(before)
    expect((await treeHere(shop)).files.toSorted()).toEqual(['cart.ts', 'new file.ts', 'price.ts'])
  })

  test('a new symlink shows the path it holds, and never the file outside the checkout', async () => {
    await symlink(join(folder, 'outside.md'), join(shop, 'escape.md'))
    const { parts } = await diffHere(shop, 'uncommitted')
    await rm(join(shop, 'escape.md'))
    expect(parts[0]?.patch).toContain(`+${join(folder, 'outside.md')}`)
    expect(parts[0]?.patch).not.toContain('# Outside')
  })

  test('a commit no checkout holds says so', async () => {
    expect(diffHere(shop, 'abcdef1')).rejects.toThrow('orders on this machine does not hold the commit abcdef1.')
  })

  test('a commit link names its repository and its commit, and another page of GitHub names none', () => {
    expect(linkedCommit('https://github.com/Diana/Shop/commit/52794c7c')).toEqual({ repository: 'github.com/diana/shop', hash: '52794c7c' })
    expect(linkedCommit('https://github.com/Diana/Shop/pull/3')).toBeUndefined()
  })
})
