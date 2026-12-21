import { provide } from '@cmodjs/core/mod.js'
import { threadSchema } from '../shared/board.js'
import { call, connection } from './cmod.js'

export const openedKinds = ['thread', 'channel', 'project']

export async function hrefOf(base: string, kind: string, id: string): Promise<string | null> {
  if (kind === 'channel') return `${base}/board?channel=${encodeURIComponent(id)}`
  if (kind === 'project') {
    const [owner, name] = id.split('/')
    return owner === undefined || name === undefined ? null : `${base}/projects/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
  }
  if (kind !== 'thread') return null
  const channel = await call(threadSchema, 'cmod/Board', 'thread', [null, id]).then(
    (thread) => thread.message.channel,
    () => undefined,
  )
  return `${base}/board?${channel === undefined ? '' : `channel=${encodeURIComponent(channel)}&`}thread=${encodeURIComponent(id)}`
}

type Opener = { readonly kinds: () => string[]; readonly open: (reference: { readonly kind: string; readonly id: string }) => Promise<{ href: string } | null> }

const provideTyped = provide as unknown as (name: 'cmod/Opener', methods: Opener) => unknown

export const baseOf = (tailnetName: string | undefined, port: number): string => (tailnetName === undefined || tailnetName === '' ? `http://127.0.0.1:${port}` : `https://${tailnetName}`)

export async function provideOpener(port: number): Promise<void> {
  await connection()
  const base = baseOf(process.env['CMOD_TAILNET_NAME'], port)
  provideTyped('cmod/Opener', {
    kinds: () => openedKinds,
    open: async (reference) => {
      const href = await hrefOf(base, reference.kind, reference.id)
      return href === null ? null : { href }
    },
  })
}
