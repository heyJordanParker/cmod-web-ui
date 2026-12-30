import { useQuery } from '@tanstack/react-query'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export const useChannels = () => useQuery(queries.channels())

/** The channels with what a person just did drawn on them. */
export const useShownChannels = () => useShown(queries.channels())

/** The newest threads of every channel. */
export const useShownThreads = () => useShown(queries.threads([], []))
