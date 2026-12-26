import { describe, expect, test } from 'bun:test'
import { canRun, chipsOf, emptyLine, pickCommand, pickOption, rowsFor, slotOf, stepBack, suggested, type Command } from '../src/shared/command-line.js'

const stage: Command = { id: 'stage', label: 'Set stage', group: 'This thread', slots: [{ prompt: 'Which stage', options: [{ id: 'build', label: 'Build' }, { id: 'verify', label: 'Verify' }] }], run: () => undefined }
const follow: Command = { id: 'follow', label: 'Follow', group: 'This thread', slots: [], run: () => undefined }
const dent: Command = { id: 'channel:dent', label: 'dent', group: 'Channels', slots: [], isPlace: true, run: () => undefined }
const commands = [stage, follow, dent]

const labels = (line: Parameters<typeof chipsOf>[0]) => chipsOf(line).map((chips) => chips.map((chip) => chip.label))
const rows = (line: Parameters<typeof rowsFor>[0], query = '') => rowsFor(line, commands, query).map((row) => row.label)

describe('the command menu', () => {
  test('a command asks for its argument, and the answer finishes it', () => {
    const asked = pickCommand(emptyLine, stage)
    expect(slotOf(asked)?.prompt).toBe('Which stage')
    expect(rows(asked, 'ver')).toEqual(['Verify'])
    expect(canRun(asked)).toBe(false)
    const done = pickOption(asked, { id: 'verify', label: 'Verify' })
    expect(labels(done)).toEqual([['Set stage', 'Verify']])
    expect(canRun(done)).toBe(true)
  })

  test('two commands run together, each once, and no place joins them', () => {
    const one = pickOption(pickCommand(emptyLine, stage), { id: 'build', label: 'Build' })
    expect(rows(one)).toEqual(['Follow'])
    expect(labels(pickCommand(one, follow))).toEqual([['Set stage', 'Build'], ['Follow']])
  })

  test('Backspace takes one chip back at a time and asks for it again', () => {
    const done = pickCommand(pickOption(pickCommand(emptyLine, stage), { id: 'build', label: 'Build' }), follow)
    const one = stepBack(done)
    expect(labels(one)).toEqual([['Set stage', 'Build']])
    const two = stepBack(one)
    expect(labels(two)).toEqual([['Set stage']])
    expect(slotOf(two)?.prompt).toBe('Which stage')
    expect(stepBack(two)).toEqual(emptyLine)
    expect(stepBack(emptyLine)).toEqual(emptyLine)
  })

  test('with nothing picked, every command and place is found by its letters', () => {
    expect(rows(emptyLine)).toEqual(['Set stage', 'Follow', 'dent'])
    expect(rows(emptyLine, 'den')).toEqual(['dent'])
    const session: Command = { id: 'session:1', label: 'Fix the login', words: 'parkerlabs', group: 'Sessions', slots: [], isPlace: true, run: () => undefined }
    expect(rowsFor(emptyLine, [...commands, session], 'parkerlabs').map((row) => row.label)).toEqual(['Fix the login'])
  })

  test('what is picked most and latest comes first among equal matches, and an ended session last', () => {
    const session = (id: string, isEnded: boolean): Command => ({ id: `session:${id}`, label: `shop ${id}`, group: 'Sessions', slots: [], isPlace: true, isEnded, run: () => undefined })
    const sessions = [session('ended', true), session('b', false), session('c', false)]
    expect(rowsFor(emptyLine, sessions, 'shop', { 'session:c': 5, 'session:ended': 9 }).map((row) => row.id)).toEqual(['session:c', 'session:b', 'session:ended'])
  })

  test('before a letter is typed, it suggests only what was picked', () => {
    expect(suggested(commands, { 'channel:dent': 2, 'command:follow': 7 }).map((each) => each.label)).toEqual(['Follow', 'dent'])
  })

  test('a thread is found by words of its title, and never by the first letters of them', () => {
    const thread: Command = { id: 'thread:1', label: 'A sleeping session takes prompts late', group: 'Threads', slots: [], isPlace: true, run: () => undefined }
    expect(rowsFor(emptyLine, [thread], 'session takes').map((row) => row.id)).toEqual(['thread:1'])
    expect(rowsFor(emptyLine, [thread], 'slpl')).toEqual([])
  })

  const titled = (id: string, label: string): Command => ({ id: `thread:${id}`, label, group: 'Threads', slots: [], isPlace: true, run: () => undefined })

  test('a thread is found by any words of its title, in any order, after one that holds them together', () => {
    const threads = [titled('1', 'I’m considering moving back to opus 5.5. Opus 5.6 has been terrible.'), titled('2', 'A test for considering opus'), titled('3', 'The menu is slow')]
    const found = (query: string) => rowsFor(emptyLine, threads, query).map((row) => row.id)
    expect(found('Opus 5.6')).toEqual(['thread:1'])
    expect(found('opus considering')).toEqual(['thread:1', 'thread:2'])
    expect(found('considering opus')).toEqual(['thread:2', 'thread:1'])
    expect(found('considring terible')).toEqual(['thread:1'])
  })

  test('a title that holds the words stands over a name whose first letters fit', () => {
    const channel: Command = { id: 'channel:m', label: 'more end nights ulster', group: 'Channels', slots: [], isPlace: true, run: () => undefined }
    expect(rowsFor(emptyLine, [channel, titled('3', 'The menu is slow')], 'menu').map((row) => row.id)).toEqual(['thread:3', 'channel:m'])
  })
})
