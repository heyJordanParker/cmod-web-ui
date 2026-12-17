import { z } from 'zod'
import { logEntrySchema, modSchema, optionSpecSchema, optionsSchema, type InstalledMod, type OptionSpec } from '../shared/schemas.js'
import { providerMods, runCmod } from './cmod.js'

export const ourMods = ['cmod', 'inbox', 'anyhost', 'roles', 'oneclaude', 'totalrecall', 'rulebook', 'cmod-web-ui', 'cmod-herdr-ui', 'cmod-claude-code'] as const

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

export type Section = 'sessions' | 'board' | 'inbox' | 'machines' | 'usage' | 'roles' | 'settings' | 'log'

const sectionNeeds: Readonly<Record<Section, { readonly mod: OurMod; readonly provider?: string }>> = {
  sessions: { mod: 'cmod' },
  board: { mod: 'cmod', provider: 'cmod/Board' },
  inbox: { mod: 'inbox', provider: 'inbox/Inbox' },
  machines: { mod: 'anyhost', provider: 'anyhost/Machines' },
  usage: { mod: 'oneclaude', provider: 'oneclaude/Pool' },
  roles: { mod: 'roles', provider: 'roles/Roles' },
  settings: { mod: 'cmod' },
  log: { mod: 'cmod' },
}

export async function sectionsOn(mods: readonly ModRow[]): Promise<Section[]> {
  const on = new Set(mods.filter((mod) => mod.isOn).map((mod) => mod.name))
  const sections = await Promise.all(
    (Object.entries(sectionNeeds) as [Section, (typeof sectionNeeds)[Section]][]).map(async ([section, needs]) => {
      if (!on.has(needs.mod)) return undefined
      if (needs.provider === undefined) return section
      const providing = await providerMods(needs.provider).catch((error: unknown) => {
        console.error(`cmod-web-ui could not list the providers of ${needs.provider}, so the ${section} section stays hidden: ${error instanceof Error ? error.message : String(error)}`)
        return []
      })
      return providing.length > 0 ? section : undefined
    }),
  )
  return sections.filter((section) => section !== undefined)
}

export type ModsNow = { readonly mods: readonly ModRow[]; readonly sections: readonly Section[] }

let current: Promise<ModsNow> | undefined

export function modsNow(): Promise<ModsNow> {
  current ??= (async () => {
    const mods = await listMods()
    return { mods, sections: await sectionsOn(mods) }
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
