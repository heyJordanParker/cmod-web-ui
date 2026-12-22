import { linkOn } from '../../shared/links.js'
import { queries, queryClient } from './query.js'

export const linkTo = (href: string): string => linkOn(queryClient.getQueryData(queries.meta().queryKey)?.address ?? location.origin, href, location.origin)

export const copyLinkTo = (href: string): void => void navigator.clipboard.writeText(linkTo(href))
