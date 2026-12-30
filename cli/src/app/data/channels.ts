import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useShown } from '../lib/pending.js'
import { prefetchThreads, queries } from '../lib/query.js'

export const useChannels = () => useQuery(queries.channels())

/** The channels with what a person just did drawn on them. */
export const useShownChannels = () => useShown(queries.channels())

/** The newest threads of every channel. */
export const useShownThreads = () => useShown(queries.threads([], []))

/** Reads each channel's threads before the person opens one. */
export const useThreadsAhead = () => useEffect(() => void prefetchThreads(), [])
