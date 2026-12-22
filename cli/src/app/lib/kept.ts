/**
 * The page keeps its answers for a day, and drops them all when this number changes. Raise it only when the page can no
 * longer read an answer it kept, which `tests/kept.test.ts` says through `bun run check`.
 */
export const keptVersion = '1'
