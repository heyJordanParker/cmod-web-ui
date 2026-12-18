import { describe, expect, test } from 'bun:test'
import { encodeMentions, linkMentions, mentionable, plainMentions } from '../src/shared/mentions.js'

const sessions = [
  { id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce', title: 'project-manager', lastAt: '2026-12-18T09:00:00Z' },
  { id: 'd784a290-3900-4af1-9c53-adf42b208f67', title: 'jarvis', lastAt: '2026-12-18T08:00:00Z' },
  { id: '665d8413-fdb8-49df-a208-59061bad5f57', title: 'jarvis', lastAt: '2026-12-18T09:30:00Z' },
  { id: '345d8519-d589-441b-947d-8f4fe33a0aaa', title: 'php#', lastAt: '2026-12-18T07:00:00Z' },
  { id: '11111111-2222-3333-4444-555555555555', title: 'PHP# laws lane builder', lastAt: '2026-12-18T07:00:00Z' },
]

describe('mentions in board messages', () => {
  test('a posted mention draws as a link the message view turns into a name', () => {
    expect(linkMentions('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] Which task carries it?')).toBe(
      '[@0ab74aa1-6e4f-497f-bb21-98e89a26d0ce](#mention/0ab74aa1-6e4f-497f-bb21-98e89a26d0ce) Which task carries it?',
    )
  })

  test('a mention cut short after its handle still names its session', () => {
    expect(plainMentions('drawn raw as @[person+0ab74aa1-...] instead', sessions)).toBe('drawn raw as @project-manager instead')
  })

  test('a mention inside code stays as typed', () => {
    expect(linkMentions('run `cmod board reply @[person+0ab74aa1]` and @0ab74aa1')).toBe('run `cmod board reply @[person+0ab74aa1]` and [@0ab74aa1](#mention/0ab74aa1)')
  })

  test('a title line shows the mentioned session by its title', () => {
    expect(plainMentions('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] asks @665d8413 and @[person+99999999-0000]', sessions)).toBe('@project-manager asks @jarvis and @99999999')
  })

  test('a typed @title posts as the newest session with that title', () => {
    expect(encodeMentions('@jarvis and @php#, see `@jarvis`. Thanks @project-manager.', sessions)).toBe(
      '@[person+665d8413-fdb8-49df-a208-59061bad5f57] and @[person+345d8519-d589-441b-947d-8f4fe33a0aaa], see `@jarvis`. Thanks @[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce].',
    )
  })

  test('an @word that names no session posts as typed', () => {
    expect(encodeMentions('email me@jarvis.dev or tag @jarvisx and @types/node', sessions)).toBe('email me@jarvis.dev or tag @jarvisx and @types/node')
  })

  test('the picker lists one row per title, titles that start with the typed text first', () => {
    expect(mentionable('ph', sessions).map((session) => session.title)).toEqual(['php#', 'PHP# laws lane builder'])
    expect(mentionable('jar', sessions).map((session) => session.id)).toEqual(['665d8413-fdb8-49df-a208-59061bad5f57'])
  })
})
