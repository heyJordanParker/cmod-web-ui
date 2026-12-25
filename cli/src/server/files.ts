import { $ } from 'bun'
import { provide } from '@cmodjs/core/mod.js'
import { lstat, readlink, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join } from 'node:path'
import { changesSchema, diffSchema, fileAnswerSchema, firstHolding, isMarkdown, treeSchema, type AskedThread, type Commit, type FileAnswer } from '../shared/files.js'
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

const isThread = (asked: AskedThread | undefined): asked is AskedThread => asked !== undefined && /^th_[a-z0-9]+$/.test(asked.id) && /^[\d:.TZ-]+$/.test(asked.since)

const commitLine = '--format=%H%x1f%s%x1f%an%x1f%cI%x1f%at'

const commitsIn = (log: string) =>
  log.split('\0').filter((line) => line.trim() !== '').map((line) => {
    const [hash = '', title = '', author = '', at = '', written = ''] = line.trim().split('\x1f')
    return { hash, title, author, at, written }
  })

/** The commits a thread's agents made: each one that names the thread, and those on the thread's own branches. */
async function commitsOfThread(root: string, thread: string, since: string): Promise<Commit[]> {
  const base = await baseOf(root)
  const [named, own] = await Promise.all([
    git(root, 'log', '-z', '--all', `--since=${since}`, '--fixed-strings', `--grep=${thread}`, commitLine),
    git(root, 'log', '-z', `--since=${since}`, commitLine, `--glob=refs/heads/*/${thread}`, `--glob=refs/remotes/*/*/${thread}`, '--not', 'HEAD', ...(base === undefined ? [] : [base])),
  ])
  // A rebase or a landing makes a second copy of a commit with its title kept, and the newest one is what the thread did.
  const seen = new Map([...commitsIn(named), ...commitsIn(own)].toSorted((a, b) => Number(a.written) - Number(b.written)).map((commit) => [commit.title, commit]))
  return [...seen.values()].toSorted((a, b) => Number(b.written) - Number(a.written)).map(({ written: _, ...commit }) => commit)
}

/** The branch a checkout's own is compared with. */
async function baseOf(root: string): Promise<string | undefined> {
  const base = (await git(root, 'rev-parse', '--abbrev-ref', 'origin/HEAD')).trim()
  if (base !== '' && base !== 'origin/HEAD') return base
  for (const name of ['origin/main', 'origin/master', 'main', 'master']) if ((await git(root, 'rev-parse', '--verify', '--quiet', name)) !== '') return name
  return undefined
}

const repositoryOf = (address: string) => /github\.com[:/](.+?)(\.git)?$/.exec(address.trim())?.[1] ?? null

export async function changesHere(path: string, inside = '', thread?: AskedThread) {
  const root = await rootOf(path)
  const at = `:(literal)${inside}`
  const only = inside === '' ? [] : ['--', at]
  const [address, base, status, log, ofThread] = await Promise.all([
    git(root, 'remote', 'get-url', 'origin'),
    baseOf(root),
    git(root, 'status', '--porcelain', '--no-renames', ...only),
    git(root, 'log', '-z', `-${newest}`, commitLine, ...only),
    isThread(thread) ? commitsOfThread(root, thread.id, thread.since) : [],
  ])
  return { repository: repositoryOf(address), base: base ?? null, isUncommitted: status !== '', thread: ofThread, commits: commitsIn(log).map(({ written: _, ...commit }) => commit) }
}

const mostDiff = 1_500_000
const mostOfOneFile = 300_000
const mostNewFiles = 200

/** Leaves whole files out of a diff that is too large to draw, and names them. */
export function fitted(patch: string, room = mostDiff): { readonly patch: string; readonly leftOut: readonly string[] } {
  const leftOut: string[] = []
  let size = 0
  const kept = patch.split(/^(?=diff --git )/m).filter((part) => {
    if (part.length <= mostOfOneFile && size + part.length <= room) return (size += part.length) > 0
    leftOut.push(/^diff --git a\/.* b\/(.*)$/m.exec(part)?.[1] ?? '')
    return false
  })
  return { patch: kept.join(''), leftOut }
}

/** A new file as git would write its diff, read without a change to the checkout's index. */
async function newFile(root: string, name: string): Promise<string> {
  const head = `diff --git a/${name} b/${name}\nnew file mode 100644\n`
  const path = join(root, name)
  // Git holds a symlink as the path it points to, which can be outside the checkout.
  const link = (await lstat(path)).isSymbolicLink() ? await readlink(path) : undefined
  const file = Bun.file(path)
  if (link === undefined && file.size > mostOfOneFile) return head + ' '.repeat(mostOfOneFile)
  const text = link ?? (await file.text().catch(() => ''))
  if (text === '') return head
  if (text.includes('\u0000')) return `${head}Binary files /dev/null and b/${name} differ\n`
  const lines = text.replace(/\n$/, '').split('\n')
  return `${head}--- /dev/null\n+++ b/${name}\n@@ -0,0 +1,${lines.length} @@\n${lines.map((line) => `+${line}`).join('\n')}\n${text.endsWith('\n') ? '' : '\\ No newline at end of file\n'}`
}

/** Everything that differs from a commit in the files as they are now, new ones included. */
async function workingDiff(root: string, from: string, options: readonly string[]) {
  const [tracked, others] = await Promise.all([git(root, 'diff', ...options, from), git(root, 'ls-files', '-z', '--others', '--exclude-standard')])
  const added = others.split('\0').filter((file) => file !== '')
  const { patch, leftOut } = fitted(tracked + (await Promise.all(added.slice(0, mostNewFiles).map((name) => newFile(root, name)))).join(''))
  return { parts: patch === '' ? [] : [{ commit: null, patch }], leftOut: [...leftOut, ...added.slice(mostNewFiles)] }
}

/** The diff of a thread's commits, of the branch, of what is uncommitted, or of one commit. */
export async function diffHere(path: string, what: string, thread?: AskedThread, isEverySpace = false) {
  const root = await rootOf(path)
  const options = ['--no-ext-diff', '--no-color', ...(isEverySpace ? [] : ['--ignore-all-space'])]
  if (what === 'uncommitted') return workingDiff(root, 'HEAD', options)
  if (what === 'branch') {
    const base = await baseOf(root)
    if (base === undefined) throw new Error('This repository has no main branch to compare with.')
    return workingDiff(root, (await git(root, 'merge-base', 'HEAD', base)).trim(), options)
  }
  if (what !== 'thread' && !/^[0-9a-f]{7,40}$/.test(what)) throw new Error('A commit is named by its hash.')
  const commits = what === 'thread' ? (isThread(thread) ? await commitsOfThread(root, thread.id, thread.since) : []) : commitsIn(await git(root, 'log', '-z', '-1', commitLine, what)).map(({ written: _, ...commit }) => commit)
  if (what !== 'thread' && commits.length === 0) throw new Error(`${basename(root)} on this machine does not hold the commit ${what.slice(0, 7)}.`)
  let room = mostDiff
  const leftOut: string[] = []
  const parts = (await Promise.all(commits.map(async (commit) => ({ commit, whole: await git(root, 'show', '--format=', '--first-parent', ...options, commit.hash) })))).map(({ commit, whole }) => {
    const fit = fitted(whole, room)
    room -= fit.patch.length
    leftOut.push(...fit.leftOut)
    return { commit, patch: fit.patch }
  })
  return { parts, leftOut }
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
export const changesOn = async (machine: string, path: string, inside: string, thread: AskedThread | undefined) => changesSchema.parse(await askMachine(machine, 'changes', path, inside, thread))
export const diffOn = async (machine: string, path: string, what: string, thread: AskedThread | undefined, isEverySpace: boolean) => diffSchema.parse(await askMachine(machine, 'diff', path, what, thread, isEverySpace))

export async function provideFiles(): Promise<void> {
  await connection()
  ;(provide as unknown as (name: string, methods: typeof calls) => unknown)(filesInterface, calls)
}
