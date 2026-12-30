import { describe, expect, test } from 'bun:test'
import { withoutAnswers } from '../src/shared/answers.js'
import { choicesFor, startsName } from '../src/shared/known.js'
import { encodeMentions, linkReferences, partsOf, referencesIn, referencesOf, refOf, refsIn, withParents } from '../src/shared/mentions.js'
import { plainOf, titleOf } from '../src/app/lib/text.js'

const sessions = [
  { id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce', title: 'project-manager', lastAt: '2026-12-18T09:00:00Z', cwd: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: 'd784a290-3900-4af1-9c53-adf42b208f67', title: 'jarvis', lastAt: '2026-12-18T08:00:00Z', cwd: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: '665d8413-fdb8-49df-a208-59061bad5f57', title: 'jarvis', lastAt: '2026-12-18T09:30:00Z', cwd: '/dev/parkerlabs', repository: 'github.com/acme/parkerlabs' },
  { id: '345d8519-d589-441b-947d-8f4fe33a0aaa', title: 'php#', lastAt: '2026-12-18T07:00:00Z', cwd: '/dev/php-sharp', repository: 'github.com/acme/php-sharp' },
  { id: '11111111-2222-3333-4444-555555555555', title: 'PHP# laws lane builder', lastAt: '2026-12-18T07:00:00Z', cwd: '/dev/php-sharp', repository: 'github.com/acme/php-sharp' },
  { id: '6a9f9ff3-75a6-48d0-b44c-e41e57558dfa', title: 'cmod-web-ui', agent: 'ag_bf5ng32m3ghm', lastAt: '2026-12-19T11:57:00Z', cwd: '/dev/cmod-web-ui', repository: 'github.com/acme/cmod-web-ui' },
  { id: '7b000000-0000-0000-0000-000000000000', title: 'cmod-web-ui', agent: 'ag_bf5ng32m3ghm', lastAt: '2026-12-17T10:00:00Z', cwd: '/dev/cmod-web-ui', repository: 'github.com/acme/cmod-web-ui' },
  { id: 'af4cf5be-c629-4eb3-87ce-995ba7497689', title: 'cmod', agent: 'ag_cg4otpowt7am', lastAt: '2026-12-19T11:00:00Z', cwd: '/dev/cmod', repository: 'github.com/acme/cmod' },
]

const namesOf = (sessions: readonly { readonly id: string; readonly title: string; readonly agent?: string }[]) => sessions.map(({ id, title, agent }) => ({ id: agent ?? id, name: title }))

/** The Board's directory gives each name to one agent. */
const names = namesOf(sessions).filter(({ id, name }, index, all) => !id.startsWith('d784') && all.findIndex((each) => each.name === name && !each.id.startsWith('d784')) === index)

const known = {
  names,
  sessions,
  channels: ['cmod', 'cmod-web-ui', 'php-sharp'],
  threads: [
    { id: '6649fe37-349', channel: 'cmod', title: 'Design: each cmod serve answers Board reads from a local copy', at: '2026-12-18T01:00:00Z' },
    { id: '6649fe37-6z8', channel: 'cmod-web-ui', title: 'Tag projects, agents and other entities in the browser app', at: '2026-12-18T11:41:00Z' },
  ],
}

const now = new Date('2026-12-19T12:00:00Z')

const refsOf = (linked: string) => [...linked.matchAll(/\]\((#ref\/[^)]+)\)/g)].map((match) => refOf(match[1] as string))

const hrefs = (text: string) => refsOf(linkReferences(text))

describe('references to agents, threads, channels, and projects in board messages', () => {
  test('each written form draws as a link to its entity', () => {
    expect(hrefs('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] see #6649fe37-349 in #channel:cmod for #project:acme/php-sharp.')).toEqual([
      { kind: 'agent', id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce' },
      { kind: 'thread', id: '6649fe37-349' },
      { kind: 'channel', id: 'cmod' },
      { kind: 'project', id: 'acme/php-sharp' },
    ])
  })

  test('a long thread id after # is a reference, and a bare agent handle stays as typed', () => {
    expect(hrefs('per #af4cf5be-c629-4eb3-87ce-995ba7497689-ha, ask @0ab74aa1')).toEqual([{ kind: 'thread', id: 'af4cf5be-c629-4eb3-87ce-995ba7497689-ha' }])
  })

  test("only #<id> draws: an id written bare or in backticks stays plain text, as Jordan approved in th_u433li6gtpsc-gyh", () => {
    expect(hrefs('Filed th_24udxygwwpst, see `th_7ng25rzdt3o2-e4x`, `#th_7ng25rzdt3o2-e4x` and #th_cxsujclmwlgp-eie.')).toEqual([{ kind: 'thread', id: 'th_cxsujclmwlgp-eie' }])
  })

  test('a th_ id inside a word, a path or a URL stays as typed', () => {
    expect(hrefs('my_th_24udxygwwpst and /tmp/th_24udxygwwpst.png and https://x.dev/board?thread=th_24udxygwwpst')).toEqual([])
  })

  test("Jordan's sentence draws each reference cmod found, by cmod's label, at cmod's offsets", () => {
    const text = 'it at #th_xdyghop4zsx3-cvt, and step 5 #th_akumgsnut2pa took it'
    const references = [
      { kind: 'thread', id: 'th_xdyghop4zsx3-cvt', start: 6, end: 26, label: 'Opening a session in Herdr' },
      { kind: 'thread', id: 'th_akumgsnut2pa', start: 39, end: 55, label: 'The Herdr session pane' },
    ]
    expect(linkReferences(text, references)).toBe('it at [Opening a session in Herdr](#ref/thread/th_xdyghop4zsx3-cvt/Opening%20a%20session%20in%20Herdr), and step 5 [The Herdr session pane](#ref/thread/th_akumgsnut2pa/The%20Herdr%20session%20pane) took it')
    expect(refOf('#ref/thread/th_akumgsnut2pa/The%20Herdr%20session%20pane')).toEqual({ kind: 'thread', id: 'th_akumgsnut2pa', label: 'The Herdr session pane' })
  })

  test('a label holding brackets and parentheses stays one link', () => {
    const label = "@[person+ag_cg4otpowt7am] cmod API gap 2 of 7, from Jarvis's review (#t"
    const linked = linkReferences('see #th_strdiqifypo6 now', [{ kind: 'thread', id: 'th_strdiqifypo6', start: 4, end: 20, label }])
    expect(refsOf(linked)).toEqual([{ kind: 'thread', id: 'th_strdiqifypo6', label }])
    expect(linked.endsWith(') now')).toBe(true)
  })

  test('a bare id cmod still reports stays plain text', () => {
    expect(linkReferences('Filed th_24udxygwwpst today', [{ kind: 'thread', id: 'th_24udxygwwpst', start: 6, end: 21, label: 'A title' }])).toBe('Filed th_24udxygwwpst today')
  })

  test('a label cmod could only fill with the bare id draws through the app', () => {
    const text = 'see #th_eg6jenkjftcj now'
    expect(refsOf(linkReferences(text, [{ kind: 'thread', id: 'th_eg6jenkjftcj', start: 4, end: 20, label: 'th_eg6jenkjftcj' }]))).toEqual([{ kind: 'thread', id: 'th_eg6jenkjftcj' }])
  })

  test('a channel cmod labels by its own path draws from cmod', () => {
    expect(refsOf(linkReferences('in #channel:cmod now', [{ kind: 'channel', id: 'cmod', start: 3, end: 16, label: 'cmod' }]))).toEqual([{ kind: 'channel', id: 'cmod', label: 'cmod' }])
  })

  test('a reference cmod found inside code stays as typed', () => {
    expect(linkReferences('run `cmod board read th_eg6jenkjftcj --json`', [{ kind: 'thread', id: 'th_eg6jenkjftcj', start: 20, end: 35, label: 'Agents show as session titles' }])).toBe('run `cmod board read th_eg6jenkjftcj --json`')
  })

  test("a shown part of a message keeps only its own references, at its own offsets", () => {
    const references = [
      { kind: 'agent', id: 'a', start: 16, end: 20, label: 'jarvis' },
      { kind: 'agent', id: 'b', start: 30, end: 34, label: 'cmod' },
    ]
    expect(referencesIn('---\nx: 1\n---\nHi @[a] and more @[b]', references, 'Hi @[a] and')).toEqual([{ kind: 'agent', id: 'a', start: 3, end: 7, label: 'jarvis' }])
  })

  test('a post that waits for an answer names whom it tags, also with its answers taken out', () => {
    const text = '@[person] #question\n\nShip it?\n\n**Replies**\n1. Yes\n2. No\n\nI told @[person+ag_1] too.'
    const at = text.indexOf('@[person+ag_1]')
    const references = [
      { kind: 'person', id: 'person', start: 0, end: 9, label: 'Jordan' },
      { kind: 'agent', id: 'ag_1', start: at, end: at + 14, label: 'jarvis' },
    ]
    const shown = withoutAnswers(text)
    expect(shown).not.toContain('1. Yes')
    expect(linkReferences(shown, referencesIn(text, references, shown))).toBe('[Jordan](#ref/person/person/Jordan) #question\n\nShip it?\n\n\nI told [jarvis](#ref/agent/ag_1/jarvis) too.')
  })

  test('a reference inside code, a heading, or a link fragment stays as typed', () => {
    expect(hrefs('run `cmod board reply #6649fe37-349 @[person+0ab74aa1]`\n# Title\nhttps://x.dev/#6649fe37-349 and a#channel:cmod')).toEqual([])
  })

  test('a title line names each reference in words', () => {
    expect(plainOf('@[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce] asks @665d8413 about #channel:cmod and #project:acme/php-sharp, cut @[person+0ab74aa1-...] and @[person+99999999-0000]', sessions)).toBe(
      'project-manager asks @665d8413 about cmod and php-sharp, cut project-manager and 99999999',
    )
  })

  test('a typed @name posts as the agent the directory gives', () => {
    expect(encodeMentions('@jarvis and @php#, see `@jarvis`. Thanks @project-manager.', names)).toBe(
      '@[person+665d8413-fdb8-49df-a208-59061bad5f57] and @[person+345d8519-d589-441b-947d-8f4fe33a0aaa], see `@jarvis`. Thanks @[person+0ab74aa1-6e4f-497f-bb21-98e89a26d0ce].',
    )
  })

  test('an agent posts as its agent id, and a title with spaces posts whole', () => {
    expect(encodeMentions('@cmod-web-ui and @cmod, ask @PHP# laws lane builder', names)).toBe('@[person+ag_bf5ng32m3ghm] and @[person+ag_cg4otpowt7am], ask @[person+11111111-2222-3333-4444-555555555555]')
  })

  test('a mention by agent id names the agent', () => {
    expect(plainOf('@[person+ag_bf5ng32m3ghm] and @[person+ag_cg4otpowt7am]', sessions)).toBe('cmod-web-ui and cmod')
  })

  test('a new thread id is a reference', () => {
    expect(hrefs('see #th_wdrwmruqo5zs and #th_wdrwmruqo5zs-bal.')).toEqual([
      { kind: 'thread', id: 'th_wdrwmruqo5zs' },
      { kind: 'thread', id: 'th_wdrwmruqo5zs-bal' },
    ])
  })

  test('an @word that names no session posts as typed', () => {
    expect(encodeMentions('email me@jarvis.dev or tag @jarvisx and @types/node', names)).toBe('email me@jarvis.dev or tag @jarvisx and @types/node')
  })
})

describe('the @ menu', () => {
  test('lists agents, projects, channels, then threads, each inserting its written form', () => {
    expect(choicesFor('php', known, now).map(({ kind, label, written }) => [kind, label, written])).toEqual([
      ['agent', 'php#', '@[person+345d8519-d589-441b-947d-8f4fe33a0aaa]'],
      ['agent', 'PHP# laws lane builder', '@[person+11111111-2222-3333-4444-555555555555]'],
      ['project', 'php-sharp', '@project:acme/php-sharp'],
      ['channel', 'php-sharp', '@channel:php-sharp'],
    ])
  })

  test('an exact title comes before titles that only start with it', () => {
    const more = { ...known, names: [{ id: '22222222-0000', name: 'cmod builder 2' }, { id: 'af4cf5be-0000', name: 'cmod' }], sessions: [{ id: '22222222-0000', title: 'cmod builder 2', lastAt: '2026-12-18T12:00:00Z', cwd: '/dev/cmod' }, { id: 'af4cf5be-0000', title: 'cmod', lastAt: '2026-12-18T10:00:00Z', cwd: '/dev/cmod' }] }
    expect(choicesFor('cmod', more, now).filter((choice) => choice.kind === 'agent').map((choice) => choice.label)).toEqual(['cmod', 'cmod builder 2'])
  })

  test('one agent row per name, the agent it means', () => {
    expect(choicesFor('jar', known, now).filter((choice) => choice.kind === 'agent').map((choice) => choice.id)).toEqual(['665d8413-fdb8-49df-a208-59061bad5f57'])
  })

  test('letters typed in order find a name, ignoring case, spaces, and dashes', () => {
    for (const typed of ['cmodweb', 'webui', 'cmod web ui', 'CMWU'])
      expect(choicesFor(typed, known, now).find((choice) => choice.kind === 'agent')?.label).toBe('cmod-web-ui')
  })

  test('a sentence after a lone @ is searched at once in a name of many words', () => {
    // Jordan typed this on 2026-12-25, and the page stopped for good. A session nobody named has its whole first prompt as its name, and one of 3,248 letters held the start of his sentence in millions of ways.
    const typed = ' cmod, I should be able to press backspace'
    const prompt = 'can my old draft in some house of us like do be a big life each to old places read each side so be a clean nice so put a card '
    const long = { ...known, names: [{ id: 'ag_long', name: prompt.repeat(25) }], sessions: [] }
    const before = process.cpuUsage()
    expect(choicesFor(typed, long, now).map(({ label }) => label)).toEqual([])
    const { user, system } = process.cpuUsage(before)
    expect((user + system) / 1_000_000).toBeLessThan(1)
  })

  test('a name goes on after a space only while it is the start of one', () => {
    expect(['cmod', 'PHP# laws', 'php#', 'Design: each cmod'].map((typed) => startsName(typed, known))).toEqual([true, true, true, true])
    expect([' cmod, I should', 'cmod I should', 'Design:'].map((typed) => startsName(typed, known))).toEqual([false, false, false])
  })

  test('one agent row per agent, the newest session, inserting its id', () => {
    expect(choicesFor('cmod-web', known, now).filter((choice) => choice.kind === 'agent').map(({ id, written }) => [id, written])).toEqual([['ag_bf5ng32m3ghm', '@[person+ag_bf5ng32m3ghm]']])
  })

  test('threads match by title once something is typed', () => {
    expect(choicesFor('', known, now).some((choice) => choice.kind === 'thread')).toBe(false)
    expect(choicesFor('local copy', known, now).map(({ kind, written, detail }) => [kind, written, detail])).toEqual([['thread', '@6649fe37-349', '#cmod · 1d ago']])
  })
})

describe('the message box', () => {
  const tagsIn = (text: string) => partsOf(text, names).flatMap((part) => (part.tag === undefined ? [] : [[part.tag.kind, part.tag.id, part.text]]))

  test('each written form is a chip, and one inside code stays text', () => {
    expect(tagsIn('ask @cmod-web-ui about #channel:cmod, #project:acme/cmod and #th_wdrwmruqo5zs, not `@cmod`')).toEqual([
      ['agent', 'ag_bf5ng32m3ghm', '@cmod-web-ui'],
      ['channel', 'cmod', '#channel:cmod'],
      ['project', 'acme/cmod', '#project:acme/cmod'],
      ['thread', 'th_wdrwmruqo5zs', '#th_wdrwmruqo5zs'],
    ])
  })

  test('the parts join back into the typed text', () => {
    const text = 'x @cmod y @[person+ag_cg4otpowt7am]\n\n/board `#channel:cmod` z '
    expect(partsOf(text, names).map((part) => part.text).join('')).toBe(text)
  })
})

describe('the post a waiting thread points at', () => {
  test("is the first reference in the block's reason, and none inside code", () => {
    expect(refsIn('Your question is in #th_sthdikvx6lhf-2sn7pj').map(({ kind, id }) => [kind, id])).toEqual([['thread', 'th_sthdikvx6lhf-2sn7pj']])
    expect(refsIn('waits on `#th_sthdikvx6lhf-2sn7pj`')).toEqual([])
  })
})

describe('an agent and its forks', () => {
  const live = [
    { id: 'd784a290-3900-4af1-9c53-adf42b208f67', title: 'jarvis', agent: 'ag_aqvskuv4gw6s', parent: '', lastAt: '2026-12-19T16:08:00Z', cwd: '/dev/parkerlabs' },
    { id: '6f292af6-0000', title: '@[person+d784a290-3900-4af1-9c53-adf42b208f67] Jarvis tick: give every verdict o', agent: 'ag_aqvskuv4gw6s', parent: 'd784a290-3900-4af1-9c53-adf42b208f67', lastAt: '2026-12-19T16:19:00Z', cwd: '/dev/parkerlabs' },
    { id: '192d58a1-0000', title: 'Built: ec7cc49, anyhost 0.23.0. Local gates', agent: 'ag_aqvskuv4gw6s', parent: 'd784a290-3900-4af1-9c53-adf42b208f67', lastAt: '2026-12-19T15:23:00Z', cwd: '/dev/parkerlabs' },
    { id: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce', title: 'project-manager', agent: 'ag_b6jsagi5gben', parent: '', lastAt: '2026-12-19T15:49:00Z', cwd: '/dev/parkerlabs' },
    { id: '9046810c-0000', title: '@[person+ag_aqvskuv4gw6s] Four list changes from round 1 and 2', agent: 'ag_b6jsagi5gben', parent: '0ab74aa1-6e4f-497f-bb21-98e89a26d0ce', lastAt: '2026-12-19T16:16:00Z', cwd: '/dev/parkerlabs' },
    { id: '2b199c3e-0000', title: 'jarvis: review deploy.yml deletion brief', agent: 'ag_hfs4bug2qkhp', parent: 'b0c1aad3-944c', lastAt: '2026-12-19T16:15:00Z', cwd: '/dev/dent' },
  ]
  const board = { names: [{ id: 'ag_aqvskuv4gw6s', name: 'jarvis' }, { id: 'ag_b6jsagi5gben', name: 'project-manager' }, { id: 'ag_hfs4bug2qkhp', name: 'jarvis: review deploy.yml deletion brief' }], sessions: live, channels: [], threads: [] }
  const agentRows = (query: string) => choicesFor(query, board, now).filter((choice) => choice.kind === 'agent').map(({ id, label, written }) => [id, label, written])

  test('typing @jar picks the jarvis agent by its own name, before a fork of another agent', () => {
    expect(agentRows('jar')[0]).toEqual(['ag_aqvskuv4gw6s', 'jarvis', '@[person+ag_aqvskuv4gw6s]'])
  })

  test('the project manager is found by a few letters, named as itself', () => {
    expect(agentRows('proj')[0]).toEqual(['ag_b6jsagi5gben', 'project-manager', '@[person+ag_b6jsagi5gben]'])
  })

  test("a fork's title never stands in for its agent", () => {
    expect(agentRows('').map(([, label]) => label)).not.toContain('@[person+d784a290-3900-4af1-9c53-adf42b208f67] Jarvis tick: give every verdict o')
    expect(plainOf('@[person+ag_aqvskuv4gw6s] and @[person+ag_b6jsagi5gben]', live)).toBe('jarvis and project-manager')
    expect(encodeMentions('ask @jarvis and @project-manager', board.names)).toBe('ask @[person+ag_aqvskuv4gw6s] and @[person+ag_b6jsagi5gben]')
  })

  test('each session learns its parent from the agents listing', () => {
    const bare = live.map(({ parent: _, ...rest }) => rest)
    const rows = live.map(({ id, parent }) => ({ id, parent }))
    expect(withParents<(typeof bare)[number] & { parent?: string }>(bare, rows).map((session) => session.parent)).toEqual(live.map((session) => session.parent))
  })
})

describe('agents that do not run, in the list of agents', () => {
  const agents = { ...known, names: [...known.names, { id: 'ag_waiting', name: 'webui-waiting-test' }] }
  const found = (query: string, sessions = known.sessions) => choicesFor(query, { ...agents, sessions }, now).filter(({ kind }) => kind === 'agent').map(({ label, detail }) => [label, detail === 'Not running'])

  test('stand below every agent that runs, also when their name starts with the words typed', () => {
    expect(found('webui')).toEqual([['cmod-web-ui', false], ['webui-waiting-test', true]])
  })

  test('are found by any part of their name, so an agent whose session just closed is still there', () => {
    expect(found('webui', known.sessions.filter(({ title }) => title !== 'cmod-web-ui'))).toEqual([['webui-waiting-test', true], ['cmod-web-ui', true]])
  })
})

describe('reference labels inside text that is shown as plain text', () => {
  test('each reference cmod found reads by its name alone', () => {
    const text = 'Jordan answered #th_3rtpyseylgb7 (-cvi), ask @[person+ag_x] in #channel:cmod'
    const references = [
      { kind: 'thread', id: 'th_3rtpyseylgb7', start: 16, end: 32, label: 'Holder-off click in Herdr' },
      { kind: 'agent', id: 'ag_x', start: 45, end: 59, label: 'jarvis' },
      { kind: 'channel', id: 'cmod', start: 63, end: 76, label: 'cmod' },
    ]
    expect(plainOf(text, [], references)).toBe('Jordan answered Holder-off click in Herdr (-cvi), ask jarvis in cmod')
  })

  test('a chip title drops the mentions it starts with', () => {
    expect(titleOf('@[person+ag_cg4otpowt7am] @[person+ag_y] cmod API gap 2 of 7', [])).toBe('cmod API gap 2 of 7')
    expect(titleOf('@jarvis @cmod Jordan asks jarvis', [])).toBe('Jordan asks jarvis')
  })
})

describe('a time reference, drawn in the reader zone', () => {
  test('cmod time reference draws as a time chip', () => {
    const text = 'due #time:2026-12-20T03:30Z sharp'
    expect(refsOf(linkReferences(text, [{ kind: 'time', id: '2026-12-20T03:30Z', start: 4, end: 27, label: '2026-12-20T03:30Z' }]))).toEqual([{ kind: 'time', id: '2026-12-20T03:30Z', label: '2026-12-20T03:30Z' }])
  })
})

describe('a sent post names its tags before the Board answers', () => {
  const directory = [{ id: 'ag_bf5ng32m3ghm', name: 'cmod-web-ui' }, { id: 'person', name: 'Jordan' }]
  const text = '@[person+ag_bf5ng32m3ghm] ask @[person] about `@[person+ag_bf5ng32m3ghm]` and @[person+ag_unknown]'

  test('each tag the directory names carries its name, where the Board puts it', () => {
    expect(referencesOf(text, directory)).toEqual([
      { kind: 'agent', id: 'ag_bf5ng32m3ghm', start: 0, end: 25, label: 'cmod-web-ui' },
      { kind: 'person', id: 'person', start: 30, end: 39, label: 'Jordan' },
    ])
  })

  test('the post, its title, and its plain words show the name and never the id', () => {
    const references = referencesOf('Ask @[person+ag_bf5ng32m3ghm] about it', directory)
    expect(linkReferences('Ask @[person+ag_bf5ng32m3ghm] about it', references)).toContain('[cmod-web-ui]')
    expect(titleOf('Ask @[person+ag_bf5ng32m3ghm] about it', [], references)).toBe('Ask cmod-web-ui about it')
  })
})
