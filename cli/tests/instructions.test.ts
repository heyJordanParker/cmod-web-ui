import { describe, expect, test } from 'bun:test'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { agentsIn } from '../src/server/looks.js'
import { instructionsOf } from '../src/server/routes/instructions.js'

const git = (folder: string, ...args: string[]) => Bun.spawnSync(['git', '-C', folder, ...args]).stdout.toString().trim()

function home() {
  const root = mkdtempSync(join(tmpdir(), 'instructions-'))
  mkdirSync(join(root, 'agents'))
  mkdirSync(join(root, 'skills', 'board'), { recursive: true })
  writeFileSync(join(root, 'agents', 'cto.md'), '---\nname: cto\ndescription: Software engineer and CTO\n---\n\nResearch first.\n')
  writeFileSync(join(root, 'skills', 'board', 'SKILL.md'), '---\nname: board\ndescription: Track work on the Board\n---\n\n# Board\n')
  mkdirSync(join(root, 'skills', 'broken'))
  writeFileSync(join(root, 'skills', 'broken', 'SKILL.md'), '---\nname: broken\ndescription: a: b: c\n---\n')
  writeFileSync(join(root, 'notes.md'), 'one\n')
  for (const args of [['init', '-q'], ['config', 'user.email', 'test@example.com'], ['config', 'user.name', 'Test'], ['add', '.'], ['commit', '-qm', 'chore: start']]) git(root, ...args)
  return root
}

/** The agent of a home, as cmod lists it. */
const routeOf = (root: string) =>
  instructionsOf({
    root,
    agents: () => agentsIn('github.com/me/home', root, { agents: [{ name: 'cto', description: 'Software engineer and CTO', color: null, settings: {}, definedBy: { file: { path: join(root, 'agents', 'cto.md') } } }] }),
  })

describe('agents and skills instructions', () => {
  test('lists every Skill with its description, and reads an agent', async () => {
    const route = routeOf(home())
    expect(((await (await route.request('/agents/cto')).json()) as { text: string }).text).toEndWith('Research first.\n')
    expect((await route.request('/agents/nobody')).status).toBe(404)
    expect(await (await route.request('/skills')).json()).toEqual([
      { name: 'board', description: 'Track work on the Board' },
      { name: 'broken', description: 'a: b: c' },
    ])
  })

  test('saving commits that one file and leaves other changes uncommitted', async () => {
    const root = home()
    writeFileSync(join(root, 'notes.md'), 'two\n')
    git(root, 'add', 'notes.md')
    const route = routeOf(root)
    const base = readFileSync(join(root, 'agents', 'cto.md'), 'utf8')
    const text = base.replace('Research first.', 'Research first, then build.')
    const saved = (await (await route.request('/agents/cto', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, base }) })).json()) as { commit: { subject: string }; before: string; text: string }
    expect(saved.commit.subject).toBe('docs: update the cto agent')
    expect([saved.before, saved.text]).toEqual([base, text])
    expect(git(root, 'show', '--name-only', '--format=', 'HEAD')).toBe('agents/cto.md')
    expect(git(root, 'status', '--porcelain')).toBe('M  notes.md')
  })

  test('a file changed since it was opened refuses the save', async () => {
    const root = home()
    const route = routeOf(root)
    const response = await route.request('/skills/board', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'mine', base: 'what I opened' }) })
    expect(response.status).toBe(409)
    expect(readFileSync(join(root, 'skills', 'board', 'SKILL.md'), 'utf8')).toContain('# Board')
  })
})
