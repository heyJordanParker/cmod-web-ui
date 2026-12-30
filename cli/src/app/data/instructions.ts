import { useMutation, useQuery } from '@tanstack/react-query'
import { api, read } from '../lib/api.js'
import { useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'

export type Kind = 'agents' | 'skills'

export type Saved = { readonly before: string; readonly text: string; readonly commit: { readonly hash: string; readonly subject: string } | null; readonly repository: string | null }

/** Every Skill there is a file of. */
export const useSkillFiles = () => useQuery(queries.instructions())

/** Every agent, with its icon. */
export const useLooks = () => useShown(queries.looks())

export const useInstruction = (kind: Kind, name: string, project: string | undefined) => useQuery(queries.instruction(kind, name, project))

/** Saves a text over the one it was begun from. */
export const useSaveInstruction = (kind: Kind, name: string, project: string | undefined, { onSaved, onRefused }: { readonly onSaved: (saved: Saved) => void; readonly onRefused: () => void }) =>
  useMutation({
    mutationFn: ({ text, base }: { readonly text: string; readonly base: string }) => read(api.instructions[':kind'][':name'].$put({ param: { kind, name }, query: { project }, json: { text, base } })),
    onSuccess: (saved) => {
      onSaved(saved)
      queryClient.setQueryData(queries.instruction(kind, name, project).queryKey, (before) => (before === undefined ? before : { ...before, text: saved.text }))
      void queryClient.invalidateQueries({ queryKey: ['instructions', kind] })
      if (kind === 'agents') void queryClient.invalidateQueries({ queryKey: ['looks'] })
    },
    onError: onRefused,
  })
