import { $ } from 'bun'
import { provide } from '@cmodjs/core/mod.js'
import { copyFile, mkdtemp, realpath, rm, stat } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join } from 'node:path'
import { changesSchema, diffSchema, fileAnswerSchema, firstHolding, isMarkdown, treeSchema, type FileAnswer } from '../shared/files.js'
import { connection, here, providersOf } from './cmod.js'
import { deviceNames, sessionDevice } from './devices.js'

export const filesInterface = 'cmod-web-ui/Files'

const mostBytes = 1_000_000
const mostPictureBytes = 20_000_000

const pictures: Readonly<Record<string, string>> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }

const refuse = (problem: string, isMissing = false): FileAnswer => ({ problem, isMissing })

const git = async (folder: string, ...args: readonly string[]) => (await $`git -C ${folder} -c core.quotePath=false ${args}`.quiet().nothrow()).stdout.toString()

const dataOf = async (path: string, type: string) => `data:${type};base64,${Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64')}`

/** Reads one file or folder of this machine for the file preview, from inside a git checkout only. */
export async function readFileHere(asked: string): Promise<FileAnswer> {
  const given = asked.replace(/^~(?=\/|$)/, homedir())
  if (!isAbsolute(given)) return refuse('A file opens by its full path.')
  const path = await realpath(given).catch(() => undefined)
  if (path === undefined) return refuse(`${given} does not exist.`, true)
  const about = await stat(path)
  const name = basename(path)
  const isFolder = about.isDirectory()
  const folder = isFolder ? path : dirname(path)
  const root = (await git(folder, 'rev-parse', '--show-toplevel')).trim()
  if (root === '') return refuse(`${name} is outside a git checkout, so it does not open here.`)
  const place = { path, name, place: `${basename(root)}${folder.slice(root.length)}`, root, inside: path.slice(root.length + 1), changedAt: about.mtime.toISOString() }
  const isIgnored = path !== root && (await $`git -C ${folder} check-ignore -q ${path}`.quiet().nothrow()).exitCode !== 1
  if (isFolder) return isIgnored ? refuse(`Git ignores ${name}, so it does not open here.`) : { file: { kind: 'folder', ...place } }
  if (isIgnored && !isMarkdown(path)) return refuse(`Git ignores ${name}, and an ignored file opens here only when it is Markdown.`)
  const extension = extname(name).toLowerCase()
  const picture = pictures[extension]
  if (picture !== undefined || extension === '.pdf') {
    if (about.size > mostPictureBytes) return refuse(`${name} is larger than 20 MB.`)
    return { file: picture === undefined ? { kind: 'pdf', ...place, src: await dataOf(path, 'application/pdf') } : { kind: 'picture', ...place, src: await dataOf(path, picture) } }
  }
  if (about.size > mostBytes) return refuse(`${name} is larger than 1 MB.`)
  const text = await Bun.file(path).text()
  if (text.includes('\u0000')) return refuse(`${name} is not a text file.`)
  return { file: { kind: 'text', ...place, text } }
}

/** The root of the checkout a path is in, for the calls that read a whole checkout. */
async function rootOf(path: string): Promise<string> {
  const root = isAbsolute(path) ? (await git(path, 'rev-parse', '--show-toplevel')).trim() : ''
  if (root === '') throw new Error(`${path} is outside a git checkout.`)
  return root
}

export async function treeHere(path: string) {
  const listed = await git(await rootOf(path), 'ls-files', '-z', '--cached', '--others', '--exclude-standard')
  return { files: [...new Set(listed.split('\0'))].filter((file) => file !== '') }
}

const newest = 100

export async function changesHere(path: string) {
  const root = await rootOf(path)
  const [status, log] = await Promise.all([git(root, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'), git(root, 'log', '-z', `-${newest}`, '--format=%H%x1f%s%x1f%an%x1f%cI')])
  const commits = log.split('\0').filter((line) => line !== '').map((line) => {
    const [hash = '', title = '', author = '', at = ''] = line.trim().split('\x1f')
    return { hash, title, author, at }
  })
  return { uncommitted: status.split('\0').filter((line) => line !== '').length, commits }
}

const mostDiff = 1_500_000
const mostOfOneFile = 300_000
const mostNewFiles = 200

/** Leaves whole files out of a diff that is too large to draw, and names them. */
export function fitted(patch: string): { readonly patch: string; readonly leftOut: readonly string[] } {
  const leftOut: string[] = []
  let size = 0
  const kept = patch.split(/^(?=diff --git )/m).filter((part) => {
    if (part.length <= mostOfOneFile && size + part.length <= mostDiff) return (size += part.length) > 0
    leftOut.push(/^diff --git a\/.* b\/(.*)$/m.exec(part)?.[1] ?? '')
    return false
  })
  return { patch: kept.join(''), leftOut }
}

/** One commit's diff, or what is uncommitted, new files included, for no commit. */
export async function diffHere(path: string, commit?: string) {
  const root = await rootOf(path)
  if (commit !== undefined) {
    if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error('A commit is named by its hash.')
    return fitted(await git(root, 'show', '--format=', '--first-parent', '--no-ext-diff', commit))
  }
  // A copy of the index takes the new files, so the checkout's own stays as its agents left it.
  const own = await mkdtemp(join(tmpdir(), 'cmod-web-ui-diff-'))
  try {
    const index = join(own, 'index')
    await copyFile((await git(root, 'rev-parse', '--path-format=absolute', '--git-path', 'index')).trim(), index)
    const env = { ...process.env, GIT_INDEX_FILE: index }
    const added = (await git(root, 'ls-files', '-z', '--others', '--exclude-standard')).split('\0').filter((file) => file !== '')
    const drawn = added.slice(0, mostNewFiles)
    if (drawn.length > 0) await $`git -C ${root} add --intent-to-add --pathspec-from-file=- --pathspec-file-nul < ${Buffer.from(drawn.join('\0'))}`.env(env).quiet().nothrow()
    const { patch, leftOut } = fitted((await $`git -C ${root} -c core.quotePath=false diff --no-ext-diff HEAD`.env(env).quiet().nothrow()).stdout.toString())
    return { patch, leftOut: [...leftOut, ...added.slice(mostNewFiles)] }
  } finally {
    await rm(own, { recursive: true })
  }
}

const calls = { read: readFileHere, tree: treeHere, changes: changesHere, diff: diffHere }

type Read = (path: string) => Promise<unknown>

/** Asks the machine its author's session runs on first, then this one, then the others. */
export async function openFile(path: string, from: string | undefined) {
  const [providers, mine] = await Promise.all([providersOf(filesInterface), here()])
  const others = [...deviceNames()].map(([id, name]) => {
    const read = providers.find((provider) => provider.device.id === id)?.['read'] as Read | undefined
    return { id, name, read: async () => (read === undefined ? refuse(`${name} runs no cmod-web-ui, so it shows no files.`) : fileAnswerSchema.parse(await read(path))) }
  })
  const first = from === undefined ? undefined : sessionDevice(from)
  const machines = [{ id: mine.id, name: mine.name, read: () => readFileHere(path) }, ...others]
  return firstHolding(machines.toSorted((a, b) => Number(b.id === first) - Number(a.id === first)))
}

type Call = (...args: readonly unknown[]) => Promise<unknown>

/** Asks the machine that holds an open file about its checkout. */
async function askMachine(machine: string, method: 'tree' | 'changes' | 'diff', ...args: readonly unknown[]): Promise<unknown> {
  const mine = await here()
  if (machine === mine.id) return (calls[method] as Call)(...args)
  const call = (await providersOf(filesInterface)).find((provider) => provider.device.id === machine)?.[method] as Call | undefined
  if (call === undefined) throw new Error(`${deviceNames().get(machine) ?? 'That machine'} does not answer.`)
  return call(...args)
}

export const treeOn = async (machine: string, path: string) => treeSchema.parse(await askMachine(machine, 'tree', path))
export const changesOn = async (machine: string, path: string) => changesSchema.parse(await askMachine(machine, 'changes', path))
export const diffOn = async (machine: string, path: string, commit: string | undefined) => diffSchema.parse(await askMachine(machine, 'diff', path, commit))

export async function provideFiles(): Promise<void> {
  await connection()
  ;(provide as unknown as (name: string, methods: typeof calls) => unknown)(filesInterface, calls)
}
