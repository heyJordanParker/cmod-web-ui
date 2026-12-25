import { describe, expect, test } from 'bun:test'
import { titleOf } from '../src/app/lib/text.js'
import { choicesFor, type Known } from '../src/shared/known.js'
import { linkReferences, partsOf, refOf } from '../src/shared/mentions.js'

const now = new Date('2026-12-24T08:00:00Z')

const running = (agent: string, title: string) => ({ id: `${agent}-session`, title, agent, parent: '', lastAt: '2026-12-24T07:00:00Z', cwd: `/dev/${title}` })

const known: Known = {
  names: [
    { id: 'ag_jarvis', name: 'jarvis' },
    { id: 'ag_review', name: 'Independent design review' },
    { id: 'ag_design', name: 'design' },
    ...Array.from({ length: 9 }, (_, index) => ({ id: `ag_old${index}`, name: `design round ${index}` })),
    { id: 'person', name: 'Jordan' },
  ],
  sessions: [running('ag_jarvis', 'jarvis'), running('ag_review', 'Independent design review')],
  channels: ['design-system'],
  threads: [],
}

const rows = (query: string) => choicesFor(query, known, now).map(({ group, label, detail, written }) => [group, label, detail, written])

describe('the @ list reads the directory of names', () => {
  test('an agent that ended is found by its name, below those that run', () => {
    expect(rows('design').find(([, , detail]) => detail === 'Not running')).toEqual(['Agents', 'design', 'Not running', '@[person+ag_design]'])
    expect(rows('design').map(([, label]) => label)).toContain('Independent design review')
  })

  test('the ended ones never push a channel out of reach', () => {
    expect(rows('design').filter(([, , detail]) => detail === 'Not running')).toHaveLength(5)
    expect(rows('design').at(-1)).toEqual(['Channels', 'design-system', '', '@channel:design-system'])
  })

  test('a bare @ lists the agents that run', () => {
    expect(rows('').flatMap(([group, label]) => (group === 'Agents' ? [label] : []))).toEqual(['jarvis', 'Independent design review'])
  })

  test('a bare @ lists orchestrators before a builder that was active later', () => {
    const [jarvis, review] = known.sessions
    const sessions = [{ ...review!, lastAt: '2026-12-24T07:59:00Z', agentType: 'engineer' }, { ...jarvis!, agentType: 'dent-orchestrator' }]
    expect(choicesFor('', { ...known, sessions }, now).slice(0, 2).map(({ label }) => label)).toEqual(['jarvis', 'Independent design review'])
  })

  test('the person is found by name', () => {
    expect(rows('jor')).toEqual([['People', 'Jordan', '', '@[person]']])
  })
})

describe('a reference written with @', () => {
  const drawn = (text: string) => [...linkReferences(text).matchAll(/\]\((#ref\/[^)]+)\)/g)].map((match) => refOf(match[1] as string))

  test('is the same reference as the one written with #', () => {
    for (const sign of ['@', '#'])
      expect(drawn(`${sign}th_wdrwmruqo5zs in ${sign}channel:cmod of ${sign}project:acme/cmod, ${sign}6649fe37-349`)).toEqual([
        { kind: 'channel', id: 'cmod' },
        { kind: 'project', id: 'acme/cmod' },
        { kind: 'thread', id: 'th_wdrwmruqo5zs' },
        { kind: 'thread', id: '6649fe37-349' },
      ].toSorted((a, b) => ['th_wdrwmruqo5zs', 'cmod', 'acme/cmod', '6649fe37-349'].indexOf(a.id) - ['th_wdrwmruqo5zs', 'cmod', 'acme/cmod', '6649fe37-349'].indexOf(b.id)) as never)
  })

  test('is a chip in the message box, a copied tag of a person too', () => {
    expect(partsOf('@th_wdrwmruqo5zs @channel:cmod @[person]', []).flatMap(({ tag }) => (tag === undefined ? [] : [tag.kind]))).toEqual(['thread', 'channel', 'person'])
  })

  test('stays in the title it opens, where the agents a post is sent to do not', () => {
    const references = [{ kind: 'thread', id: 'th_wdrwmruqo5zs', start: 8, end: 24, label: 'Images' }]
    expect(titleOf('@jarvis @th_wdrwmruqo5zs is done', [], references)).toBe('Images is done')
  })

  test('an old short id draws as the agent the Board names', () => {
    expect(titleOf('Ask @bd90cb30 now', [], [{ kind: 'agent', id: 'ag_jarvis', start: 4, end: 13, label: 'jarvis' }])).toBe('Ask jarvis now')
  })
})
