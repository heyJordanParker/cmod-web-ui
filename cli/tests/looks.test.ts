import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { agentsIn, authorsOf, checkoutsOf } from '../src/server/looks.js'
import { instructionsOf } from '../src/server/routes/instructions.js'
import { lookOf, withLook, type Look } from '../src/shared/looks.js'

const git = (folder: string, ...args: string[]) => Bun.spawnSync(['git', '-C', folder, ...args]).stdout.toString().trim()

const homes: string[] = []

afterAll(() => {
  for (const each of homes) rmSync(each, { recursive: true, force: true })
})

const jarvis = '---\nname: jarvis\ndescription: Decides\ncolor: orange\nicon: lightbulb\nmodel: opus\n---\n\nDecide.\n'

const webp = Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 one', 'latin1')

const png = Buffer.from('\x89PNG\r\n\x1a\ntwo', 'latin1')

const sent = (bytes: Buffer, type: string) => `data:image/${type};base64,${bytes.toString('base64')}`

const lightbulb: Look = { color: 'orange', icon: 'lightbulb', picture: null }

const newHome = () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'looks-')))
  homes.push(home)
  return home
}

/** One repository that every test starts from a copy of, because making one takes six runs of git. */
const start = join(newHome(), 'parkerlabs')

beforeAll(() => {
  mkdirSync(join(start, '.agents', 'agents'), { recursive: true })
  writeFileSync(join(start, '.agents', 'agents', 'jarvis.md'), jarvis)
  writeFileSync(join(start, 'notes.md'), 'one\n')
  git(start, 'init', '-q')
  appendFileSync(join(start, '.git', 'config'), '[user]\n\temail = test@example.com\n\tname = Test\n[core]\n\thooksPath = .git/hooks\n')
  git(start, 'add', '.')
  git(start, 'commit', '-qm', 'chore: start')
})

function project() {
  const home = newHome()
  const root = join(home, 'parkerlabs')
  const folder = join(root, '.agents', 'agents')
  const file = join(folder, 'jarvis.md')
  cpSync(start, root, { recursive: true })
  const agents = () => {
    const { name, description, color, ...settings } = Bun.YAML.parse(readFileSync(file, 'utf8').split('---\n')[1] ?? '') as Record<string, string>
    return agentsIn('github.com/me/parkerlabs', root, { agents: [{ name, description, color: color === undefined ? null : { name: color }, settings, definedBy: { file: { path: file } } }] })
  }
  const route = instructionsOf({ root, agents })
  const save = (look: Look, base: Look = lightbulb) => route.request('/agents/jarvis/look?project=me/parkerlabs', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ look, base }) })
  const committed = () => git(root, 'show', '--name-only', '--format=', 'HEAD').split('\n')
  return { home, root, folder, file, route, save, committed, agents }
}

describe('the look of an agent', () => {
  test('an icon and a color change their two lines, and commit that file alone', async () => {
    const { root, file, save, committed } = project()
    writeFileSync(join(root, 'notes.md'), 'two\n')
    git(root, 'add', 'notes.md')
    const response = await save({ color: 'blue', icon: 'rocket', picture: null })
    expect(((await response.json()) as { look: Look }).look).toEqual({ color: 'blue', icon: 'rocket', picture: null })
    expect(readFileSync(file, 'utf8')).toBe('---\nname: jarvis\ndescription: Decides\ncolor: blue\nicon: rocket\nmodel: opus\n---\n\nDecide.\n')
    expect(committed()).toEqual(['.agents/agents/jarvis.md'])
    expect(git(root, 'log', '-1', '--format=%s')).toBe('docs: set the look of the jarvis agent')
    expect(git(root, 'status', '--porcelain')).toBe('M  notes.md')
  })

  test('a file with no icon gets one under its color', () => {
    expect(withLook('---\ndescription: |\n  color: no\ncolor: blue\nmodel: opus\n---\nHi\n', { color: 'blue', icon: 'link', picture: null })).toBe('---\ndescription: |\n  color: no\ncolor: blue\nicon: link\nmodel: opus\n---\nHi\n')
    expect(withLook('---\ndescription: Probe\n---\nHi\n', { color: 'blue', icon: 'question', picture: null })).toBe('---\ndescription: Probe\ncolor: blue\nicon: question\n---\nHi\n')
  })

  test('a picture is saved beside the file, committed with it, and answered at an address of its own', async () => {
    const { root, folder, route, save, committed } = project()
    const { look } = (await (await save({ ...lightbulb, picture: sent(webp, 'webp') })).json()) as { look: Look }
    expect(committed()).toEqual(['.agents/agents/jarvis.md', '.agents/agents/jarvis.webp'])
    expect(readFileSync(join(folder, 'jarvis.md'), 'utf8')).toContain('icon: lightbulb\npicture: jarvis.webp\n')
    const answer = await route.request(String(look.picture).replace('/api/instructions', ''))
    expect([answer.headers.get('content-type'), Buffer.from(await answer.arrayBuffer())]).toEqual(['image/webp', webp])

    const second = (await (await save({ ...lightbulb, picture: sent(png, 'png') }, look)).json()) as { look: Look }
    expect(committed()).toEqual(['.agents/agents/jarvis.md', '.agents/agents/jarvis.png', '.agents/agents/jarvis.webp'])
    expect([existsSync(join(folder, 'jarvis.webp')), existsSync(join(folder, 'jarvis.png'))]).toEqual([false, true])

    await save({ color: 'red', icon: 'bug', picture: null }, second.look)
    expect(existsSync(join(folder, 'jarvis.png'))).toBe(false)
    expect(readFileSync(join(folder, 'jarvis.md'), 'utf8')).not.toContain('picture:')
    expect(git(root, 'status', '--porcelain')).toBe('')
  })

  test('a look changed meanwhile refuses the save, and so does a file that is no picture', async () => {
    const { file, save } = project()
    expect((await save({ color: 'blue', icon: 'rocket', picture: null }, { ...lightbulb, icon: 'crown' })).status).toBe(409)
    expect((await save({ ...lightbulb, picture: sent(Buffer.from('<svg/>'), 'png') })).status).toBe(400)
    expect(readFileSync(file, 'utf8')).toBe(jarvis)
  })

  test('a refused commit leaves the file, the pictures, and the index as they were, and says why', async () => {
    const { root, folder, file, save } = project()
    const { look } = (await (await save({ ...lightbulb, picture: sent(webp, 'webp') })).json()) as { look: Look }
    const before = readFileSync(file, 'utf8')
    const hook = join(root, '.git', 'hooks', 'pre-commit')
    writeFileSync(hook, '#!/bin/sh\necho "no commits today" >&2\nexit 1\n')
    chmodSync(hook, 0o755)
    const refused = await save({ ...lightbulb, picture: sent(png, 'png') }, look)
    expect([refused.status, await refused.text()]).toEqual([500, expect.stringContaining('no commits today')])
    expect(readFileSync(file, 'utf8')).toBe(before)
    expect([readFileSync(join(folder, 'jarvis.webp')), existsSync(join(folder, 'jarvis.png'))]).toEqual([webp, false])
    expect(git(root, 'status', '--porcelain')).toBe('')
  })

  test('an agent kept as a folder has its look in AGENT.md, and its instructions there too when no other file holds them', async () => {
    const { root, folder } = project()
    mkdirSync(join(folder, 'editor'))
    writeFileSync(join(folder, 'editor', 'AGENT.md'), '---\nname: editor\n---\nEdit.\n')
    const listed = { agents: [{ name: 'editor', description: '', color: null, settings: {}, definedBy: { folder: { path: join(folder, 'editor') } } }] }
    expect((await agentsIn('github.com/me/parkerlabs', root, listed))[0]).toMatchObject({ header: join(folder, 'editor', 'AGENT.md'), instructions: join(folder, 'editor', 'AGENT.md'), project: 'me/parkerlabs' })
    writeFileSync(join(folder, 'editor', 'INSTRUCTIONS.md'), 'Edit.\n')
    expect((await agentsIn('github.com/me/parkerlabs', root, listed))[0]?.instructions).toBe(join(folder, 'editor', 'INSTRUCTIONS.md'))
  })

  test('a session in a worktree and one on another computer get the look of the main checkout', async () => {
    const { home, root, agents } = project()
    const worktree = join(home, 'parkerlabs-fix')
    git(root, 'worktree', 'add', '-q', worktree)
    const here = { id: 'aaaaaaaa-1', agentType: 'jarvis', project: worktree, cwd: worktree, repository: 'github.com/me/parkerlabs' }
    expect([...checkoutsOf([here])]).toEqual([['github.com/me/parkerlabs', root]])
    const known = await agents()
    const authors = authorsOf(known, [here, { id: 'bbbbbbbb-2', agent: 'ag_two', agentType: 'jarvis', repository: 'github.com/me/parkerlabs' }, { id: 'cccccccc-3', agentType: 'jarvis', repository: 'github.com/me/other' }, { id: 'dddddddd-4' }])
    const iconOf = (id: string) => lookOf({ agents: known, authors }, id)?.icon
    expect(['aaaaaaaa', 'bbbbbbbb-2', 'ag_two', 'cccccccc', 'dddddddd'].map(iconOf)).toEqual(['lightbulb', 'lightbulb', 'lightbulb', undefined, undefined])
  })
})
