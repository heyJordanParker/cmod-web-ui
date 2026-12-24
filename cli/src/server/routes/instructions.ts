import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { existsSync } from 'node:fs'
import { readdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { z } from 'zod'
import { looksNow } from '../looks.js'

const kinds = { agents: 'agent', skills: 'skill' } as const

type Kind = keyof typeof kinds

const kind = z.object({ kind: z.enum(['agents', 'skills']) })

const named = z.object({ kind: z.enum(['agents', 'skills']), name: z.string().regex(/^[\w.-]+$/) })

const descriptionOf = (text: string) => {
  if (!text.startsWith('---\n')) return ''
  const header = text.slice(4, text.indexOf('\n---', 4))
  try {
    const front = Bun.YAML.parse(header) as { readonly description?: unknown } | null
    return typeof front?.description === 'string' ? front.description.replace(/\s+/g, ' ').trim() : ''
  } catch {
    return /^description:[ \t]*(.+)$/m.exec(header)?.[1]?.trim() ?? ''
  }
}

async function git(folder: string, ...args: string[]) {
  const run = Bun.spawn(['git', '-C', folder, ...args], { stdout: 'pipe', stderr: 'pipe' })
  const [out, error, code] = await Promise.all([new Response(run.stdout).text(), new Response(run.stderr).text(), run.exited])
  return { out: out.trim(), error: error.trim(), code }
}

export function instructionsOf(root = join(homedir(), '.agents')) {
  const fileOf = (of: Kind, name: string) => {
    if (of === 'skills') return join(root, 'skills', name, 'SKILL.md')
    const folder = join(root, 'agents', name, 'INSTRUCTIONS.md')
    return existsSync(folder) ? folder : join(root, 'agents', `${name}.md`)
  }

  const headerOf = (of: Kind, name: string) => (of === 'agents' && existsSync(join(root, 'agents', name, 'AGENT.md')) ? join(root, 'agents', name, 'AGENT.md') : fileOf(of, name))

  async function namesOf(of: Kind) {
    const entries = await readdir(join(root, of)).catch(() => [])
    const names = entries.flatMap((entry) => (of === 'agents' && entry.endsWith('.md') ? [entry.slice(0, -3)] : existsSync(fileOf(of, entry)) && existsSync(headerOf(of, entry)) ? [entry] : []))
    return names.sort()
  }

  async function read(of: Kind, name: string) {
    const shared = fileOf(of, name)
    const file = existsSync(shared) || of === 'skills' ? shared : ((await looksNow()).agents.find((each) => each.name === name)?.path ?? shared)
    if (!existsSync(file)) throw new HTTPException(404, { message: `No ${kinds[of]} named ${name}.` })
    const path = await realpath(file)
    const repository = await git(dirname(path), 'rev-parse', '--show-toplevel')
    return { name, path, repository: repository.code === 0 ? repository.out : null, text: await readFile(path, 'utf8') }
  }

  return new Hono()
    .get('/:kind', zValidator('param', kind), async (c) => {
      const of = c.req.valid('param').kind
      const names = await namesOf(of)
      return c.json(await Promise.all(names.map(async (name) => ({ name, description: descriptionOf(await readFile(headerOf(of, name), 'utf8')) }))))
    })
    .get('/:kind/:name', zValidator('param', named), async (c) => {
      const { kind: of, name } = c.req.valid('param')
      return c.json(await read(of, name))
    })
    .put('/:kind/:name', zValidator('param', named), zValidator('json', z.object({ text: z.string(), base: z.string() })), async (c) => {
      const { kind: of, name } = c.req.valid('param')
      const { text, base } = c.req.valid('json')
      if (process.env['CMOD_PROGRAM'] === 'cmod-web-ui-look') throw new HTTPException(403, { message: 'The prototype writes no agent file.' })
      const before = await read(of, name)
      if (before.text !== base) throw new HTTPException(409, { message: `${name} changed on disk since you opened it. Its newer text is loaded.` })
      if (text === before.text) return c.json({ ...before, before: before.text, commit: null })
      await writeFile(before.path, text)
      if (before.repository === null) return c.json({ ...before, text, before: before.text, commit: null })
      const message = `docs: update the ${name} ${kinds[of]}`
      const committed = await git(before.repository, 'commit', '--quiet', '-m', message, '--', before.path)
      if (committed.code !== 0) throw new HTTPException(500, { message: `Saved ${basename(before.path)}, but git commit failed: ${committed.error || committed.out}` })
      const commit = await git(before.repository, 'log', '-1', '--format=%h%x09%s', '--', before.path)
      const [hash = '', subject = ''] = commit.out.split('\t')
      return c.json({ ...before, text, before: before.text, commit: { hash, subject } })
    })
}

export const instructionsRoute = instructionsOf()
