import { describe, expect, test } from 'bun:test'
import { choicesFor, type Known } from '../src/shared/mentions.js'
import { byPicks, pickedAgain } from '../src/shared/picks.js'
import { skillChoices } from '../src/shared/skills.js'

const day = 24 * 3_600_000

const now = Date.parse('2026-12-22T12:00:00Z')

const skills = new Map(['agent-browser', 'ardia', 'board', 'plan-tests', 'write-plan'].map((name) => [name, []]))

const skillNames = (query: string, picks: Readonly<Record<string, number>>) => skillChoices(query, skills, [], { descriptions: {} } as never, picks).map((each) => each.id)

const known: Known = { names: [], sessions: [], channels: ['anyhost', 'cmod', 'dent'], threads: [] }

describe('the order of a menu', () => {
  test("a pick's number is Raycast's: 100 points, halved every 10 days", () => {
    expect(pickedAgain(undefined, now)).toBeCloseTo(now + 10 * day * Math.log2(100), 0)
    expect(pickedAgain(pickedAgain(undefined, now - 10 * day), now)).toBeCloseTo(now + 10 * day * Math.log2(150), 0)
  })

  test('picked twice comes before picked once, and one pick today before one 40 days ago', () => {
    const once = pickedAgain(undefined, now)
    const ranks = { twice: pickedAgain(once, now), once, old: pickedAgain(undefined, now - 40 * day) }
    expect(['never', 'old', 'once', 'twice'].toSorted(byPicks(ranks, (each) => each, () => 0))).toEqual(['twice', 'once', 'old', 'never'])
  })

  test('picked Skills come first, and the rest stay A to Z', () => {
    expect(skillNames('', { 'skill:write-plan': now, 'skill:board': now + day })).toEqual(['board', 'write-plan', 'agent-browser', 'ardia', 'plan-tests'])
  })

  test('the words typed decide before the picks', () => {
    expect(skillNames('pla', { 'skill:write-plan': now })).toEqual(['plan-tests', 'write-plan'])
  })

  test('a picked channel leads its own group', () => {
    expect(choicesFor('', known, new Date(now), { 'channel:dent': now }).map((each) => each.id)).toEqual(['dent', 'anyhost', 'cmod'])
  })
})
