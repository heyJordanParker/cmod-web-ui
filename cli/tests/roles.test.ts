import { describe, expect, test } from 'bun:test'
import { roleOf, rolesIn, sessionsOf } from '../src/shared/roles.js'

const builder = { name: 'builder', description: 'Builds one thread.', color: 'green', instructions: 'Build.' }
const writer = { name: 'writer', description: 'Writes the instructions.', color: 'purple', instructions: 'Write.' }
const answer = (...roles: readonly object[]) => ({ agents: [], roles, errors: [] })
const agent = (name: string, project: string | null, ...roles: readonly string[]) => ({ name, project, roles })

describe('a person sees each role once, with the agents that hold it', () => {
  test('one every project shares stands alone, though every project lists it', () => {
    expect(rolesIn(answer(builder), [{ project: 'me/shop', answer: answer(builder) }, { project: 'me/blog', answer: answer(builder) }], [])).toEqual([{ ...builder, project: null, agents: [] }])
  })
  test('an agent stands under each role it lists, whether or not a session of it runs', () => {
    const roles = rolesIn(answer(builder, writer), [], [agent('engineer', null, 'builder'), agent('editor', 'me/blog', 'builder', 'writer'), agent('reader', null)])
    expect(roles.map((role) => role.agents)).toEqual([[{ name: 'editor', project: 'me/blog' }, { name: 'engineer', project: null }], [{ name: 'editor', project: 'me/blog' }]])
  })
  test("a project's own role takes that project's agents, and the shared one keeps the others", () => {
    const own = { ...builder, instructions: 'Build the shop.' }
    const roles = rolesIn(answer(builder), [{ project: 'me/shop', answer: answer(own) }], [agent('shop-builder', 'me/shop', 'builder'), agent('engineer', null, 'builder')])
    expect(roles).toEqual([
      { ...builder, project: null, agents: [{ name: 'engineer', project: null }] },
      { ...own, project: 'me/shop', agents: [{ name: 'shop-builder', project: 'me/shop' }] },
    ])
  })
})

test("a badge takes the color of the project's own role, and else of the shared one", () => {
  const roles = [{ ...builder, project: null }, { ...builder, project: 'me/shop', color: 'red' }]
  const colorOf = (project: string | null, name = 'builder') => roleOf(roles, { project }, name)?.color
  expect([colorOf('me/shop'), colorOf('me/blog'), colorOf(null), colorOf('me/shop', 'writer')]).toEqual(['red', 'green', 'green', undefined])
})

test("a person sees an agent's running sessions, and a project's agent has those of its project alone", () => {
  const sessions = [
    { id: 'a', agentType: 'builder', repository: 'github.com/me/shop' },
    { id: 'b', agentType: 'builder', repository: 'github.com/me/blog' },
    { id: 'c', agentType: undefined, repository: undefined },
  ]
  expect(sessionsOf({ name: 'builder', project: 'me/shop' }, sessions).map((each) => each.id)).toEqual(['a'])
  expect(sessionsOf({ name: 'builder', project: null }, sessions).map((each) => each.id)).toEqual(['a', 'b'])
})
