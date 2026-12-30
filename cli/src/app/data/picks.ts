import { useQuery } from '@tanstack/react-query'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

/** What a person picked before, which orders what is suggested. */
export const usePicks = () => useQuery(queries.picks())

export const useShownPicks = () => useShown(queries.picks())
