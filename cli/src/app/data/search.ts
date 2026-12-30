import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import type { AskedPlaces } from '../../shared/places.js'
import { queries } from '../lib/query.js'

export const useFilePlaces = (asked: AskedPlaces, enabled: boolean) => useInfiniteQuery({ ...queries.filePlaces(asked), enabled, placeholderData: keepPreviousData })

export const usePostPlaces = (asked: AskedPlaces, enabled: boolean) => useInfiniteQuery({ ...queries.postPlaces(asked), enabled, placeholderData: keepPreviousData })
