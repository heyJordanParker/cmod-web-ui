import { describe, expect, test } from 'bun:test'
import { inMenuOrder, isOwnOf, startingAs, type StartAgent } from '../src/shared/start-as.js'

const agent = (name: string, more: Partial<StartAgent> = {}): StartAgent => ({ name, description: '', isOwn: false, isDefault: false, ...more })

const dent = [agent('tester'), agent('cto', { isDefault: true }), agent('dent-orchestrator', { isOwn: true })]

describe('the agent a new session starts as', () => {
  test("the menu lists the project's own agents first, then the rest A to Z", () => {
    expect(inMenuOrder(dent).map((each) => each.name)).toEqual(['dent-orchestrator', 'cto', 'tester'])
  })

  test("an agent is the project's own when a file, a folder, or a mod of that project defines it", () => {
    const own = (project: unknown, definedBy: Parameters<typeof isOwnOf>[1]['definedBy']) => isOwnOf('/work/dent', { project, definedBy })
    expect(own(null, { file: { path: '/work/dent/.agents/agents/dent-orchestrator.md' } })).toBe(true)
    expect(own(null, { folder: { path: '/work/dent/.agents/agents/dent-orchestrator' } })).toBe(true)
    expect(own({ path: '/work/dent' }, {})).toBe(true)
    expect(own(null, { file: { path: '/home/.agents/agents/cto.md' } })).toBe(false)
    expect(own(null, { file: { path: '/work/dent-old/.agents/agents/x.md' } })).toBe(false)
  })

  test('an untouched menu shows the default and names no agent', () => {
    expect(startingAs(dent, undefined)).toEqual({ shown: 'cto', named: undefined })
  })

  test('a picked agent is shown and named', () => {
    expect(startingAs(dent, 'tester')).toEqual({ shown: 'tester', named: 'tester' })
  })

  test('a pick the next folder lacks falls back to its default', () => {
    expect(startingAs([agent('cto', { isDefault: true })], 'dent-orchestrator')).toEqual({ shown: 'cto', named: undefined })
  })

  test('a folder with no default shows none', () => {
    expect(startingAs([agent('tester')], undefined)).toEqual({ shown: undefined, named: undefined })
  })
})
