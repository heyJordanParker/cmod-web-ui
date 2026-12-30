import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

export const usePool = () => useShown(queries.usage())
