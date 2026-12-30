import { useQuery } from '@tanstack/react-query'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export const useRoles = () => useQuery(queries.roles())

/** How each agent looks, and the roles it has. */
export const useLooks = () => useShown(queries.looks())

export const useRoleSessions = () => useShown(queries.sessions())
