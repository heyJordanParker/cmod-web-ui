import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { existsSync } from 'node:fs'
import { readdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { z } from 'zod'
import { withLook } from '../../shared/looks.js'
import { tell } from '../live.js'
import { agentFiles, looksNow, noteLook, pictureOf, shownLook, type AgentFile } from '../looks.js'

const kinds = { agents: 'agent', skills: 'skill' } as const

type Kind = keyof typeof kinds

const name = z.string().regex(/^[\w.-]+$/)

const named = z.object({ kind: z.enum(['agents', 'skills']), name })

const word = z.string().regex(/^[a-z][a-z-]*$/)

const lookSchema = z.object({ color: word.nullable(), icon: word.nullable(), picture: z.string().nullable() })

/** The project an agent belongs to. One every project shares has none. */
const inProject = z.object({ project: z.string().optional() })

/** The dialog cuts a picture to 256 pixels, which is under 200 KB in every format it writes. */
const pictureLimit = 500_000

/** The bytes of a picture as the page sends it, and the ending its format has. */
function pictureIn(sent: string): { readonly bytes: Uint8Array; readonly ending: 'webp' | 'png' } {
  const bytes = Uint8Array.from(Buffer.from(/^data:image\/(?:webp|png);base64,(.+)$/.exec(sent)?.[1] ?? '', 'base64'))
  const isWebp = Buffer.from(bytes.subarray(0, 4)).toString('latin1') === 'RIFF' && Buffer.from(bytes.subarray(8, 12)).toString('latin1') === 'WEBP'
  const isPng = Buffer.from(bytes.subarray(1, 4)).toString('latin1') === 'PNG'
  if ((!isWebp && !isPng) || bytes.length > pictureLimit) throw new HTTPException(400, { message: 'This is no WebP or PNG picture under 500 KB.' })
  return { bytes, ending: isWebp ? 'webp' : 'png' }
}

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

const repositoryOf = async (path: string) => {
  const found = await git(dirname(path), 'rev-parse', '--show-toplevel')
  return found.code === 0 ? found.out : null
}

/** Commits these files alone, whatever else is staged. */
async function commitOf(repository: string, message: string, paths: readonly string[]) {
  const committed = await git(repository, 'commit', '--quiet', '-m', message, '--', ...paths)
  if (committed.code !== 0) throw new Error(committed.error || committed.out)
  const [hash = '', subject = ''] = (await git(repository, 'log', '-1', '--format=%h%x09%s', '--', ...paths)).out.split('\t')
  return { hash, subject }
}

/** Writes an agent's look into its file, with its picture beside it, and commits both. A refused commit leaves everything as it was. */
async function saveLook(agent: AgentFile, look: z.infer<typeof lookSchema>): Promise<{ readonly saved: AgentFile; readonly commit: { readonly hash: string; readonly subject: string } | null }> {
  const text = await readFile(agent.header, 'utf8')
  const before = pictureOf(agent)
  const isKept = look.picture !== null && look.picture === shownLook(agent).picture
  const sent = look.picture === null || isKept ? undefined : pictureIn(look.picture)
  const picture = isKept ? agent.picture : sent === undefined ? null : `${agent.name}.${sent.ending}`
  const next = withLook(text, { ...look, picture })
  const saved = { ...agent, ...look, picture }
  if (next === text && sent === undefined) return { saved, commit: null }
  const path = sent === undefined ? undefined : join(dirname(agent.header), `${agent.name}.${sent.ending}`)
  const old = before === undefined || isKept ? undefined : { path: before.path, bytes: await readFile(before.path) }
  const there = path === undefined || path === old?.path || !existsSync(path) ? undefined : await readFile(path)
  const repository = await repositoryOf(agent.header)
  const isTracked = async (file: string) => repository !== null && (await git(repository, 'ls-files', '--error-unmatch', '--', file)).code === 0
  const isNew = path !== undefined && !(await isTracked(path))
  const isOldTracked = old !== undefined && (await isTracked(old.path))
  try {
    if (old !== undefined && old.path !== path) await unlink(old.path)
    if (path !== undefined && sent !== undefined) await writeFile(path, sent.bytes)
    await writeFile(agent.header, next)
    if (repository === null) return { saved, commit: null }
    if (isNew) {
      const added = await git(repository, 'add', '--', path)
      if (added.code !== 0) throw new Error(added.error || added.out)
    }
    const commit = await commitOf(repository, `docs: set the look of the ${agent.name} agent`, [...new Set([...(next === text ? [] : [agent.header]), ...(path === undefined ? [] : [path]), ...(old !== undefined && isOldTracked ? [old.path] : [])])])
    return { saved, commit }
  } catch (error) {
    if (isNew && repository !== null) await git(repository, 'rm', '--cached', '--quiet', '--ignore-unmatch', '--', path)
    if (path !== undefined && there === undefined && path !== old?.path && existsSync(path)) await unlink(path)
    if (path !== undefined && there !== undefined) await writeFile(path, there)
    if (old !== undefined) await writeFile(old.path, old.bytes)
    await writeFile(agent.header, text)
    throw new HTTPException(500, { message: `Nothing was saved, because git refused the commit: ${error instanceof Error ? error.message : String(error)}` })
  }
}

export function instructionsOf({ root = join(homedir(), '.agents'), agents = agentFiles }: { readonly root?: string; readonly agents?: () => Promise<readonly AgentFile[]> } = {}) {
  const skillAt = (skill: string) => join(root, 'skills', skill, 'SKILL.md')

  async function agentNamed(name: string, project: string | undefined): Promise<AgentFile> {
    const found = (await agents()).filter((each) => each.name === name && (project === undefined || each.project === project))
    const agent = found.find((each) => each.project === null) ?? found[0]
    if (agent === undefined) throw new HTTPException(404, { message: `No agent named ${name}.` })
    return agent
  }

  async function read(of: Kind, name: string, project: string | undefined) {
    const file = of === 'agents' ? (await agentNamed(name, project)).instructions : skillAt(name)
    if (!existsSync(file)) throw new HTTPException(404, { message: `No ${kinds[of]} named ${name}.` })
    const path = await realpath(file)
    return { name, path, repository: await repositoryOf(path), text: await readFile(path, 'utf8') }
  }

  return new Hono()
    .get('/agents', async (c) => c.json(await looksNow()))
    .get('/skills', async (c) => {
      const names = (await readdir(join(root, 'skills')).catch(() => [])).filter((each) => existsSync(skillAt(each))).sort()
      return c.json(await Promise.all(names.map(async (each) => ({ name: each, description: descriptionOf(await readFile(skillAt(each), 'utf8')) }))))
    })
    .get('/agents/:name/picture', zValidator('param', z.object({ name })), zValidator('query', inProject), async (c) => {
      const picture = pictureOf(await agentNamed(c.req.valid('param').name, c.req.valid('query').project))
      if (picture === undefined) throw new HTTPException(404, { message: `${c.req.valid('param').name} has no picture.` })
      return c.body(await Bun.file(picture.path).arrayBuffer(), 200, { 'content-type': picture.type, 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' })
    })
    .put('/agents/:name/look', zValidator('param', z.object({ name })), zValidator('query', inProject), zValidator('json', z.object({ look: lookSchema, base: lookSchema })), async (c) => {
      const { name } = c.req.valid('param')
      const { project } = c.req.valid('query')
      const { look, base } = c.req.valid('json')
      const before = await agentNamed(name, project)
      const shown = shownLook(before)
      if (shown.color !== base.color || shown.icon !== base.icon || shown.picture !== base.picture) throw new HTTPException(409, { message: `${name} got another look since this page read it.` })
      const { saved, commit } = await saveLook(before, look)
      noteLook(saved)
      tell({ type: 'looks' })
      return c.json({ look: shownLook(saved), commit })
    })
    .get('/:kind/:name', zValidator('param', named), zValidator('query', inProject), async (c) => {
      const { kind: of, name } = c.req.valid('param')
      return c.json(await read(of, name, c.req.valid('query').project))
    })
    .put('/:kind/:name', zValidator('param', named), zValidator('query', inProject), zValidator('json', z.object({ text: z.string(), base: z.string() })), async (c) => {
      const { kind: of, name } = c.req.valid('param')
      const { text, base } = c.req.valid('json')
      const before = await read(of, name, c.req.valid('query').project)
      if (before.text !== base) throw new HTTPException(409, { message: `${name} changed on disk since you opened it. Its newer text is loaded.` })
      if (text === before.text) return c.json({ ...before, before: before.text, commit: null })
      await writeFile(before.path, text)
      if (before.repository === null) return c.json({ ...before, text, before: before.text, commit: null })
      const commit = await commitOf(before.repository, `docs: update the ${name} ${kinds[of]}`, [before.path]).catch((error: Error) => {
        throw new HTTPException(500, { message: `Saved ${basename(before.path)}, but git commit failed: ${error.message}` })
      })
      return c.json({ ...before, text, before: before.text, commit })
    })
}

export const instructionsRoute = instructionsOf()
