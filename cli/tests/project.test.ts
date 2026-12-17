import { describe, expect, test } from 'bun:test'
import { checkoutsOf, commitsOf, isIn, summed } from '../src/shared/project.js'

describe('the project dashboard numbers, as Herdr counts them', () => {
  test('a project is every checkout anyhost knows for it on this machine', () => {
    const rows = [
      { repo: 'github.com/heyjordanparker/dent', repoFolder: '', cwd: '/dev/dent', machine: 'mac' },
      { repo: 'github.com/heyjordanparker/dent', repoFolder: 'docs/agents', cwd: '/dev/dent/worktrees/design/docs/agents', machine: 'mac' },
      { repo: 'github.com/heyjordanparker/dent', repoFolder: '', cwd: '/dev/dent/worktrees/speed', machine: 'mac' },
      { repo: 'github.com/heyjordanparker/dent', repoFolder: '', cwd: '/s/dent', machine: 'studio' },
      { repo: 'github.com/heyjordanparker/dent', repoFolder: '', cwd: '/dev/dent/worktrees/gone', machine: 'mac', deleted: true },
      { repo: 'github.com/heyjordanparker/cmod', repoFolder: '', cwd: '/dev/cmod', machine: 'mac' },
    ]
    expect(checkoutsOf('heyjordanparker/dent', rows, 'mac')).toEqual(['/dev/dent', '/dev/dent/worktrees/design', '/dev/dent/worktrees/speed'])
  })

  test('adds each minute across checkouts, counting every kind of token', () => {
    const tokens = (n: number) => ({ input: n, output: n, cache_read: n, cache_write: n })
    const rows = summed([{ rows: [{ key: '17:01', label: '17:01', tokens: tokens(1) }] }, { rows: [{ key: '17:01', label: '17:01', tokens: tokens(2) }, { key: '17:02', label: '17:02', tokens: tokens(1) }] }], (row: { label: string }) => ({ label: row.label }))
    expect(rows).toEqual([{ label: '17:01', tokens: 12 }, { label: '17:02', tokens: 4 }])
  })

  test('lists the newest commits of every checkout once, each with the checkout it came from', () => {
    const logs = ['aaaaaaaaaaaa\t300\tfix: c\nbbbbbbbbbbbb\t100\tfix: a', 'aaaaaaaaaaaa\t300\tfix: c\ncccccccccccc\t200\tfix: b']
    expect(commitsOf(logs, ['/dev/dent', '/dev/dent/worktrees/speed'])).toEqual([
      { hash: 'aaaaaaaaa', at: 300_000, subject: 'fix: c', checkout: 'dent' },
      { hash: 'ccccccccc', at: 200_000, subject: 'fix: b', checkout: 'speed' },
      { hash: 'bbbbbbbbb', at: 100_000, subject: 'fix: a', checkout: 'dent' },
    ])
  })

  test('counts a session inside any checkout of the project', () => {
    const inDent = isIn(['/dev/dent', '/dev/dent/worktrees/speed'])
    expect(['/dev/dent', '/dev/dent/src', '/dev/dent/worktrees/speed/app', '/dev/dentist', null].map(inDent)).toEqual([true, true, true, false, false])
  })
})
