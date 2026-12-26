import { z } from 'zod'
import type { Named } from '../shared/mentions.js'
import { person } from '../shared/account.js'
import { actAs } from './account.js'
import { app } from './callers.js'
import { call } from './cmod.js'

const directorySchema = z.looseObject({ agents: z.record(z.string(), z.string()), people: z.record(z.string(), z.string()), names: z.record(z.string(), z.string()) })

/** A session with no title of its own is named by its first prompt, which can be several lines or open with a tag, and nobody types that. */
const isTyped = (name: string) => name.trim() !== '' && !name.includes('\n') && !name.startsWith('@[')

let current: Promise<Named[]> | undefined

let telling: ReturnType<typeof setTimeout> | undefined

/** Reads the names again once one means someone else. Several that change together are told once. */
export function forgetNames(tell: () => void): void {
  current = undefined
  telling ??= setTimeout(() => {
    telling = undefined
    tell()
  }, 2_000)
}

export const namesNow = (): Promise<Named[]> => {
  if (current !== undefined) return current
  const reading = readNames()
  current = reading
  reading.catch(() => {
    if (current === reading) current = undefined
  })
  return reading
}

/** Every name the Board knows, each with the one agent or person it means. A post and the @ list read the same names, and so does every account. */
async function readNames(): Promise<Named[]> {
  const { agents, people, names } = await call(directorySchema, 'cmod/Board', 'labels', [actAs(person, app)])
  const known = new Map<string, Named>()
  for (const id of Object.values(names)) {
    const name = people[id] ?? agents[id] ?? ''
    if (isTyped(name)) known.set(id, { id, name })
  }
  return [...known.values()]
}
