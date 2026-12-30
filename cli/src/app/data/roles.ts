import { useQuery } from '@tanstack/react-query'
import { queries } from '../lib/query.js'

export const useRoles = () => useQuery(queries.roles())
