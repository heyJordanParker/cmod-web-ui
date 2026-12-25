import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { person } from '../shared/account.js'
import { accountNow } from './account.js'
import { callHere, cmodStore } from './cmod.js'

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

const folder = `${cmodStore}/data/cmod-web-ui/test-users`

const fileOf = (account: string) => join(folder, `${account}.json`)

const values = z.record(z.string(), z.unknown())

function testValues(): Record<string, unknown> {
  try {
    return values.parse(JSON.parse(readFileSync(fileOf(accountNow()), 'utf8')))
  } catch (error) {
    if ((error as { readonly code?: string }).code === 'ENOENT') return {}
    throw error
  }
}

/** What the app keeps for an account outside the Board: drafts, picks, and the order of the sidebar. The person's is on every machine, and a test user's in one file here. */
export const ownValues = async (): Promise<Record<string, unknown>> => (accountNow() === person ? ((await callHere(values.nullable(), keyValue, 'all', [store])) ?? {}) : testValues())

export const ownValue = async (key: string): Promise<unknown> => (accountNow() === person ? callHere(z.unknown(), keyValue, 'get', [store, key]) : testValues()[key])

export async function keepOwn(key: string, value: unknown): Promise<void> {
  if (accountNow() === person) return void (await callHere(z.unknown(), keyValue, 'set', [store, key, value]))
  mkdirSync(folder, { recursive: true })
  writeFileSync(fileOf(accountNow()), JSON.stringify({ ...testValues(), [key]: value }))
}

/** Deletes what was kept for each test user the Board has no more. */
export function forgetTestUsers(isThere: (account: string) => boolean): void {
  mkdirSync(folder, { recursive: true })
  for (const name of readdirSync(folder)) if (!isThere(name.replace(/\.json$/, ''))) rmSync(join(folder, name))
}
