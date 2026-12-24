import { describe, expect, test } from 'bun:test'
import { listedSchema } from '../src/server/skills.js'
import { linkSkills, partsOf } from '../src/shared/mentions.js'
import { audienceOf, readersOf, skillChoices, skillsFor, type Skills } from '../src/shared/skills.js'

const skills: Skills = {
  here: 'mac',
  descriptions: { board: 'Track work', secrets: "dent's vault", verify: 'Check it', 'plan-tests': 'List tests', 'write-plan': 'Write a Plan', docker: 'Run images' },
  personOnly: ['batch'],
  machines: { mac: ['board', 'plan-tests', 'write-plan', 'verify'], server: ['board', 'docker'] },
  projects: [
    { machine: 'mac', folder: '/dev/dent', repository: 'github.com/owner/dent', own: ['secrets'] },
    { machine: 'mac', folder: '/dev/dent/worktrees/design', repository: 'github.com/owner/dent', own: ['secrets', 'layout'] },
    { machine: 'server', folder: '/root/anyhost', repository: '', own: ['relay'] },
  ],
  agents: { ag_ended: 0, ag_far: 2, '6a9f9ff3': 0 },
}

const session = (id: string, title: string, agent: string, project: string, device = 'mac') => ({ id, title, agent, project, lastAt: '2026-12-22T06:00:00Z', device: { id: device } })

const sessions = [session('11111111-1', 'web', 'ag_web', '/dev/web'), session('22222222-2', 'dent', 'ag_dent', '/dev/dent')]

const directory = [{ id: 'ag_web', name: 'web' }, { id: 'ag_dent', name: 'dent' }]

const names = (text: string, audience: Parameters<typeof readersOf>[1]) => [...skillsFor(readersOf(text, audience, skills, sessions, directory), audience, skills).keys()]

describe('whose Skills a box and a post hold', () => {
  test('a tagged agent brings its own project, over the assignee', () => {
    expect(names('@dent /', { agent: 'ag_web' })).toContain('secrets')
    expect(names('/', { agent: 'ag_web' })).not.toContain('secrets')
  })

  test('an agent that ended keeps its project, by agent or by session', () => {
    expect(names('@[person+ag_ended] /', {})).toContain('secrets')
    expect(names('@[person+6a9f9ff3-75a6-48d0-b44c-e41e57558dfa] /', {})).toContain('secrets')
  })

  test("an agent of another machine has that machine's Skills only", () => {
    expect(names('/', { agent: 'ag_far' })).toEqual(['board', 'docker', 'relay'])
  })

  test("with no agent, a channel's main checkout answers, and a channel of no project the machine", () => {
    expect(names('/', { channel: 'dent' })).toEqual(['board', 'plan-tests', 'write-plan', 'verify', 'secrets'])
    expect(names('/', { channel: 'how-we-work' })).toEqual(['board', 'plan-tests', 'write-plan', 'verify'])
  })

  test("a session's box and a new session's read their own place, whatever the text tags", () => {
    expect(names('@dent /', { session: '11111111-1' })).not.toContain('secrets')
    expect(names('@web /', { place: { machine: '', folder: '/dev/dent' } })).toContain('secrets')
  })

  test('a thread asks its assignee, and one Jordan holds asks its channel', () => {
    expect(audienceOf({ channel: 'dent', by: { actor: 'person' }, task: { for: 'person+ag_web' } })).toEqual({ channel: 'dent', agent: 'ag_web' })
    expect(audienceOf({ channel: 'dent', by: { actor: 'person' }, task: { for: null } })).toEqual({ channel: 'dent', agent: undefined })
  })
})

describe('a Skill only a person can call', () => {
  const withBatch: Skills = { ...skills, machines: { mac: ['batch', 'board'] } }
  const at = (audience: Parameters<typeof readersOf>[1]) => [...skillsFor(readersOf('/', audience, withBatch, sessions, directory), audience, withBatch).keys()]

  test('is in the boxes that write to a session', () => {
    expect(at({ session: '11111111-1' })).toEqual(['batch', 'board'])
    expect(at({ place: { machine: '', folder: '/dev/web' } })).toEqual(['batch', 'board'])
  })

  test('is in no box that writes to the Board, where an agent reads it', () => {
    expect(at({ agent: 'ag_web' })).toEqual(['board'])
    expect(at({ channel: 'web' })).toEqual(['board'])
  })
})

describe('the / list', () => {
  const rows = (query: string, text: string) => {
    const readers = readersOf(text, {}, skills, sessions, directory)
    return skillChoices(query, skillsFor(readers, {}, skills), readers, skills)
  }

  test('lists A to Z, then the closest name first as letters arrive', () => {
    expect(rows('', '@web').map((row) => row.label)).toEqual(['/board', '/plan-tests', '/verify', '/write-plan'])
    expect(rows('pla', '@web').map((row) => row.label)).toEqual(['/plan-tests', '/write-plan'])
  })

  test('names the one reader that has a Skill the other lacks', () => {
    expect(rows('secrets', '@web @dent').map((row) => row.detail)).toEqual(["Only dent. dent's vault"])
    expect(rows('board', '@web @dent').map((row) => row.detail)).toEqual(['Track work'])
  })
})

describe('a /name in a text', () => {
  const known = new Map([['board', 1], ['cmod:sessions', 1], ['tmp', 1]])

  const tags = (text: string) => partsOf(text, [], known).flatMap((part) => (part.tag === undefined ? [] : [part.text]))

  test('is a Skill at the start, after a space, and in brackets', () => {
    expect(tags('/board then /cmod:sessions, and (/board).')).toEqual(['/board', '/cmod:sessions', '/board'])
  })

  test('stays text in a path, a web address, code, and an unknown name', () => {
    expect(tags('/tmp/board src/board https://a.b/board `/board` /nope /board.md')).toEqual([])
  })

  test('draws as a link outside code and links', () => {
    expect(linkSkills('use /board, not `/board` or [the /board page](/x)', known)).toBe('use [/board](#skill/board), not `/board` or [the /board page](/x)')
  })
})

describe("a folder's Skills", () => {
  test('hold each one a person can call, and none that only an agent can', () => {
    const { skills } = listedSchema.parse({
      skills: [
        { name: 'board', description: 'Track work', folder: { path: '/skills/board' }, project: null },
        { name: 'loop', description: 'Run again', folder: null, project: null },
        { name: 'principle-one-way', description: 'One name', folder: null, project: null, isUserInvocable: false },
      ],
    })
    expect(skills.map((each) => each.name)).toEqual(['board', 'loop'])
  })
})
