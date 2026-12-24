import { describe, expect, test } from 'bun:test'
import { checkoutsOf, commitsOf, costsOf, isIn, summed } from '../src/shared/project.js'

describe('the project dashboard numbers, as Herdr counts them', () => {
  test('a project is every checkout anyhost knows for it on this machine', () => {
    const rows = [
      { repo: 'github.com/acme/shop', repoFolder: '', cwd: '/dev/shop', machine: 'mac' },
      { repo: 'github.com/acme/shop', repoFolder: 'docs/agents', cwd: '/dev/shop/worktrees/design/docs/agents', machine: 'mac' },
      { repo: 'github.com/acme/shop', repoFolder: '', cwd: '/dev/shop/worktrees/speed', machine: 'mac' },
      { repo: 'github.com/acme/shop', repoFolder: '', cwd: '/s/shop', machine: 'studio' },
      { repo: 'github.com/acme/shop', repoFolder: '', cwd: '/dev/shop/worktrees/gone', machine: 'mac', deleted: true },
      { repo: 'github.com/heyjordanparker/cmod', repoFolder: '', cwd: '/dev/cmod', machine: 'mac' },
    ]
    expect(checkoutsOf('acme/shop', rows, 'mac')).toEqual(['/dev/shop', '/dev/shop/worktrees/design', '/dev/shop/worktrees/speed'])
  })

  test('adds each minute across checkouts, counting every kind of token', () => {
    const tokens = (n: number) => ({ input: n, output: n, cache_read: n, cache_write: n })
    const rows = summed([{ rows: [{ key: '17:01', label: '17:01', tokens: tokens(1) }] }, { rows: [{ key: '17:01', label: '17:01', tokens: tokens(2) }, { key: '17:02', label: '17:02', tokens: tokens(1) }] }], (row: { label: string }) => ({ label: row.label }))
    expect(rows).toEqual([{ label: '17:01', tokens: 12 }, { label: '17:02', tokens: 4 }])
  })

  test('lists the newest commits of every checkout once, each with the checkout it came from', () => {
    const logs = ['aaaaaaaaaaaa\t300\tfix: c\nbbbbbbbbbbbb\t100\tfix: a', 'aaaaaaaaaaaa\t300\tfix: c\ncccccccccccc\t200\tfix: b']
    expect(commitsOf(logs, ['/dev/shop', '/dev/shop/worktrees/speed'])).toEqual([
      { hash: 'aaaaaaaaa', at: 300_000, subject: 'fix: c', checkout: 'shop' },
      { hash: 'ccccccccc', at: 200_000, subject: 'fix: b', checkout: 'speed' },
      { hash: 'bbbbbbbbb', at: 100_000, subject: 'fix: a', checkout: 'shop' },
    ])
  })

  test('counts a session inside any checkout of the project', () => {
    const inDent = isIn(['/dev/shop', '/dev/shop/worktrees/speed'])
    expect(['/dev/shop', '/dev/shop/src', '/dev/shop/worktrees/speed/app', '/dev/shopist', null].map(inDent)).toEqual([true, true, true, false, false])
  })

  test('a commit took the work of every turn that made it, and says how many commits share that work', () => {
    const row = (commit: string, n: number) => ({ group: { commit }, input: n, output: n, cacheRead: n, cacheCreation: n, activeMs: n * 60_000 })
    expect(costsOf([row('aaa', 10), row('aaa, bbb, aaa', 1), row('ccc', 2), row('none', 50)], 'commit')).toEqual({
      aaa: { tokens: 44, activeMs: 660_000, shared: 2 },
      bbb: { tokens: 4, activeMs: 60_000, shared: 2 },
      ccc: { tokens: 8, activeMs: 120_000, shared: 1 },
    })
  })
})
