import { describe, expect, test } from 'bun:test'
import { canRun, chipsOf, emptyLine, pickCommand, pickOption, rowsFor, slotOf, stepBack, type Command } from '../src/shared/command-line.js'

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
})
