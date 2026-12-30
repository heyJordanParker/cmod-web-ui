import { useMutation, useQuery } from '@tanstack/react-query'
import type { ModRow } from '../../server/mods.js'
import { eachRow, withFields } from '../../shared/early.js'
import type { OptionSpec } from '../../shared/schemas.js'
import { api, read } from '../lib/api.js'
import { change, useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'

export type ModName = Parameters<typeof api.mods[':name']['on']['$post']>[0]['param']['name']

/** What this computer has: the app's sections and our mods. */
export const useMeta = () => useShown(queries.meta())

/** The same as the server last said it. */
export const useServerMeta = () => useQuery(queries.meta())

export const useModOptions = (mod: string, enabled: boolean) => useShown({ ...queries.options(mod), enabled })

export const useSaveOption = (mod: ModName, name: string, spec: OptionSpec) =>
  useMutation({ mutationFn: (next: string) => change({ lane: mod, draws: spec.sensitive === true ? [] : [{ key: queries.options(mod).queryKey, isExact: true, draw: (held: { readonly person: Readonly<Record<string, unknown>> }) => (String(held.person[name]) === next ? held : { ...held, person: { ...held.person, [name]: next } }) }], refused: `${spec.title ?? name} not saved`, send: () => read(api.mods[':name'].options.$put({ param: { name: mod }, json: { key: name, value: next } })) }) })

export const useTurnMod = (name: ModName) =>
  useMutation({ mutationFn: (isOn: boolean) => change({ lane: name, draws: [{ key: queries.meta().queryKey, isExact: true, draw: (meta: { readonly mods: readonly ModRow[] }) => withFields(meta, { mods: eachRow(meta.mods, (each) => (each.name === name ? withFields(each, { isOn }) : each)) }) }], refused: isOn ? `${name} not turned on` : `${name} not turned off`, send: () => read(isOn ? api.mods[':name'].on.$post({ param: { name } }) : api.mods[':name'].off.$post({ param: { name } })) }) })

export const useRemoveMod = (name: ModName, onRemoved: () => void) =>
  useMutation({
    mutationFn: () => read(api.mods[':name'].remove.$post({ param: { name } })),
    onSuccess: onRemoved,
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['meta'] }), queryClient.invalidateQueries({ queryKey: ['options'] })]),
  })
