import { describe, expect, test } from 'bun:test'
import { choicesFor, encodeMentions, linkReferences, plainReferences, refOf } from '../src/shared/mentions.js'

const sessions = [
  { id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce', title: 'project-manager', lastAt: '2026-12-18T09:00:00Z', project: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: 'd784a290-3900-4af1-9c53-adf42b208f67', title: 'jarvis', lastAt: '2026-12-18T08:00:00Z', project: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: '665d8413-fdb8-49df-a208-59061bad5f57', title: 'jarvis', lastAt: '2026-12-18T09:30:00Z', project: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: '345d8519-d589-441b-947d-8f4fe33a0aaa', title: 'php#', lastAt: '2026-12-18T07:00:00Z', project: '/dev/php-sharp', repository: 'github.com/acme/php-sharp' },
  { id: '11111111-2222-3333-4444-555555555555', title: 'PHP# laws lane builder', lastAt: '2026-12-18T07:00:00Z', project: '/dev/php-sharp', repository: 'github.com/acme/php-sharp' },
]

const known = {
  sessions,
  channels: ['cmod', 'cmod-web-ui', 'php-sharp'],
  threads: [
    { id: '6649fe37-349', channel: 'cmod', title: 'Design: each cmod serve answers Board reads from a local copy', at: '2026-12-18T01:00:00Z' },
    { id: '6649fe37-6z8', channel: 'cmod-web-ui', title: 'Tag projects, agents and other entities in the browser app', at: '2026-12-18T11:41:00Z' },
  ],
}

const hrefs = (text: string) => [...linkReferences(text).matchAll(/\]\((#ref\/[^)]+)\)/g)].map((match) => refOf(match[1] as string))

describe('references to agents, threads, channels, and projects in board messages', () => {
  test('each written form draws as a link to its entity', () => {
    expect(hrefs('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] see #6649fe37-349 in #channel:cmod for #project:acme/php-sharp.')).toEqual([
      { kind: 'agent', id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce' },
      { kind: 'thread', id: '6649fe37-349' },
      { kind: 'channel', id: 'cmod' },
      { kind: 'project', id: 'acme/php-sharp' },
    ])
  })

  test('a long thread id and a bare agent handle are references too', () => {
    expect(hrefs('per #af4cf5be-c629-4eb3-87ce-995ba7497689-ha, ask @0ab74aa1')).toEqual([
      { kind: 'thread', id: 'af4cf5be-c629-4eb3-87ce-995ba7497689-ha' },
      { kind: 'agent', id: '0ab74aa1' },
    ])
  })

  test('a reference inside code, a heading, or a link fragment stays as typed', () => {
    expect(hrefs('run `cmod board reply #6649fe37-349 @[person+0ab74aa1]`\n# Title\nhttps://x.dev/#6649fe37-349 and a#channel:cmod')).toEqual([])
  })

  test('a title line names each reference in words', () => {
    expect(plainReferences('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] asks @665d8413 about #channel:cmod and #project:acme/php-sharp, cut @[person+0ab74aa1-...] and @[person+99999999-0000]', sessions)).toBe(
      '@project-manager asks @jarvis about #cmod and php-sharp, cut @project-manager and @99999999',
    )
  })

  test('a typed @title posts as the newest session with that title', () => {
    expect(encodeMentions('@jarvis and @php#, see `@jarvis`. Thanks @project-manager.', sessions)).toBe(
      '@[person+665d8413-fdb8-49df-a208-59061bad5f57] and @[person+345d8519-d589-441b-947d-8f4fe33a0aaa], see `@jarvis`. Thanks @[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce].',
    )
  })

  test('an @word that names no session posts as typed', () => {
    expect(encodeMentions('email me@jarvis.dev or tag @jarvisx and @types/node', sessions)).toBe('email me@jarvis.dev or tag @jarvisx and @types/node')
  })
})

describe('the @ menu', () => {
  test('lists agents, projects, channels, then threads, each inserting its written form', () => {
    expect(choicesFor('php', known).map(({ kind, label, insert }) => [kind, label, insert])).toEqual([
      ['agent', 'php#', '@php# '],
      ['agent', 'PHP# laws lane builder', '@[person+11111111-2222-3333-4444-555555555555] '],
      ['project', 'php-sharp', '#project:acme/php-sharp '],
      ['channel', '#php-sharp', '#channel:php-sharp '],
    ])
  })

  test('an exact title comes before titles that only start with it', () => {
    const more = { ...known, sessions: [{ id: '22222222-0000', title: 'cmod builder 2', lastAt: '2026-12-18T12:00:00Z', project: '/dev/cmod' }, { id: 'af4cf5be-0000', title: 'cmod', lastAt: '2026-12-18T10:00:00Z', project: '/dev/cmod' }] }
    expect(choicesFor('cmod', more).filter((choice) => choice.kind === 'agent').map((choice) => choice.label)).toEqual(['cmod', 'cmod builder 2'])
  })

  test('one agent row per title, the newest session', () => {
    expect(choicesFor('jar', known).filter((choice) => choice.kind === 'agent').map((choice) => choice.id)).toEqual(['665d8413-fdb8-49df-a208-59061bad5f57'])
  })

  test('threads match by title once something is typed', () => {
    expect(choicesFor('', known).some((choice) => choice.kind === 'thread')).toBe(false)
    expect(choicesFor('local copy', known).map(({ kind, insert, detail }) => [kind, insert, detail])).toEqual([['thread', '#6649fe37-349 ', '#cmod']])
  })
})
