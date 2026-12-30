import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export const useActivity = () => useShown(queries.activity())

export const useReadMarks = () => useShown(queries.readMarks())

export const useInboxSettings = () => useShown(queries.inboxSettings()).data
