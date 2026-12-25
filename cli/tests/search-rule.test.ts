import { ESLint } from 'eslint'
import { expect, test } from 'bun:test'

const refusedBy = async (code: string, filePath = 'src/shared/known.ts') => {
  const [result] = await new ESLint({ cwd: new URL('..', import.meta.url).pathname }).lintText(code, { filePath })
  return result!.messages.map(({ ruleId }) => ruleId)
}

test('the search that froze the page on 2026-12-25 can not be written again', async () => {
  const search = `const startsWords = (words: readonly string[], wanted: string): boolean => {
    if (wanted === '') return true
    const [word = '', ...rest] = words
    for (let size = 1; size <= word.length && wanted.startsWith(word.slice(0, size)); size++) if (startsWords(rest, wanted.slice(size))) return true
    return rest.length > 0 && startsWords(rest, wanted)
  }`
  expect(await refusedBy(search)).toEqual(['no-restricted-syntax', 'app/no-self-call', 'app/no-self-call'])
})

test('a pattern that goes back over its text is refused, also with a comment that turns the rule off', async () => {
  expect(await refusedBy('// eslint-disable-next-line\nexport const name = /^(?:[a-z]+ ?)+$/')).toContain('regexp/no-super-linear-backtracking')
})

test('a reader of a text imports no file the rule does not read', async () => {
  expect(await refusedBy("import { api } from './api.js'\napi()", 'src/app/lib/draft.ts')).toEqual(['no-restricted-imports'])
})
