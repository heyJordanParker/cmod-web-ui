import { z } from 'zod'
import { logEntrySchema, modSchema, optionSpecSchema, optionsSchema, type InstalledMod, type OptionSpec } from '../shared/schemas.js'
import { runCmod } from './cmod.js'

export const ourMods = ['cmod', 'anyhost', 'oneclaude', 'totalrecall', 'rulebook', 'cmod-web-ui', 'cmod-herdr-ui', 'cmod-claude-code'] as const

export type OurMod = (typeof ourMods)[number]

const isOurs = (name: string): name is OurMod => (ourMods as readonly string[]).includes(name)

export const baseName = (name: string) => name.split('@')[0] ?? name

export type ModRow = {
  readonly name: OurMod
  readonly version: string
  readonly state: string
  readonly isOn: boolean
  readonly isLinked: boolean
  readonly isRemoved: boolean
  readonly services: readonly string[]
  readonly unsatisfied: readonly string[]
  readonly stopped: readonly { readonly program: string; readonly reason: string }[]
  readonly options: Readonly<Record<string, OptionSpec>>
  readonly description: string
}

const pluginSchema = z.looseObject({ description: z.string().optional(), userConfig: z.record(z.string(), optionSpecSchema).optional() })

const isOnState = (state: string) => state === 'enabled' || state.startsWith('ready') || state.includes(', ready')

async function pluginOf(folder: string | undefined) {
  if (folder === undefined) return { description: '', userConfig: {} }
  const file = Bun.file(`${folder}/.claude-plugin/plugin.json`)
  if (!(await file.exists())) return { description: '', userConfig: {} }
  const parsed = pluginSchema.parse(await file.json())
  return { description: parsed.description ?? '', userConfig: parsed.userConfig ?? {} }
}

export async function listMods(): Promise<ModRow[]> {
  const installed = z.array(modSchema).parse(JSON.parse(await runCmod(['list', '--json'])))
  const byName = new Map<OurMod, InstalledMod>()
  for (const mod of installed) {
    const name = baseName(mod.name)
    if (!isOurs(name)) continue
    const known = byName.get(name)
    if (known === undefined || (!isOnState(known.state) && isOnState(mod.state))) byName.set(name, mod)
  }
  const rows = await Promise.all(
    [...byName.entries()].map(async ([name, mod]) => {
      const plugin = await pluginOf(mod.folder)
      return {
        name,
        version: mod.version,
        state: mod.state,
        isOn: isOnState(mod.state),
        isLinked: mod.state.startsWith('linked from'),
        isRemoved: mod.state.startsWith('removed'),
        services: mod.services ?? [],
        unsatisfied: mod.unsatisfied,
        stopped: mod.stopped ?? [],
        options: plugin.userConfig,
        description: plugin.description,
      } satisfies ModRow
    }),
  )
  return rows.sort((a, b) => ourMods.indexOf(a.name) - ourMods.indexOf(b.name))
}

export type Section = 'sessions' | 'board' | 'machines' | 'usage' | 'settings' | 'log'

const modOf: Readonly<Record<Section, OurMod>> = { sessions: 'cmod', board: 'cmod', machines: 'anyhost', usage: 'oneclaude', settings: 'cmod', log: 'cmod' }

/** The sections of the mods that are on. A mod's program that is away for a moment, as in its update, takes none with it. */
export function sectionsOn(mods: readonly Pick<ModRow, 'name' | 'isOn'>[]): Section[] {
  const on = new Set(mods.filter((mod) => mod.isOn).map((mod) => mod.name))
  return (Object.keys(modOf) as Section[]).filter((section) => on.has(modOf[section]))
}

export type ModsNow = { readonly mods: readonly ModRow[]; readonly sections: readonly Section[] }

let current: Promise<ModsNow> | undefined

export function modsNow(): Promise<ModsNow> {
  current ??= (async () => {
    const mods = await listMods()
    return { mods, sections: sectionsOn(mods) }
  })().catch((error: unknown) => {
    current = undefined
    throw error
  })
  return current
}

export function forgetMods(): void {
  current = undefined
}

export async function turnMod(name: OurMod, isOn: boolean): Promise<void> {
  await runCmod([isOn ? 'enable' : 'disable', name])
  forgetMods()
}

export async function removeMod(name: OurMod): Promise<void> {
  await runCmod(['remove', name])
  forgetMods()
}

export async function optionsOf(name: OurMod) {
  return optionsSchema.parse(JSON.parse(await runCmod(['options', 'get', name, '--json'])))
}

export async function setOption(name: OurMod, key: string, value: string): Promise<void> {
  await runCmod(['options', 'set', name, key, value])
}

export async function readLog() {
  return z.array(logEntrySchema).parse(JSON.parse(await runCmod(['log', '--json'])))
}

export const ourModSchema = z.enum(ourMods)
