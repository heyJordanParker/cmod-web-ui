import { useMutation, useQuery } from '@tanstack/react-query'
import { api, read } from '../lib/api.js'
import { readAgain } from '../lib/lists.js'
import { queries, queryClient } from '../lib/query.js'
import type { Range } from '../../shared/telemetry.js'

const refresh = () => queryClient.invalidateQueries({ queryKey: ['machines'] })

export const useMachines = (enabled = true) => useQuery({ ...queries.machines(), enabled })

/** Infinity's readings of each machine and its running Subagents, read again as its collector takes them. */
export const useTelemetry = () => useQuery(queries.telemetry())

export const useHistory = (machine: string, range: Range) => useQuery(queries.history(machine, range))

/** The computers that could join, read once the person asks. */
export const useCandidates = (enabled: boolean) => useQuery({ ...queries.candidates(), enabled })

export const useAddMachine = () => useMutation({ mutationFn: (target: string) => read(api.machines.$post({ json: { target } })), onSettled: refresh })

export const useInviteMachine = () => useMutation({ mutationFn: () => read(api.machines.invite.$post()) })

export const useRemoveMachine = (machine: string, onRemoved: () => void) => useMutation({ mutationFn: () => read(api.machines[':machine'].$delete({ param: { machine } })), onSuccess: onRemoved, onSettled: refresh })

export const useMoveSession = (session: string) =>
  useMutation({
    mutationFn: (machine: string) => read(api.machines[':machine'].move.$post({ param: { machine }, json: { session } })),
    onSettled: () => readAgain(['sessions']),
  })
