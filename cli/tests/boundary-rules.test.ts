import { ESLint } from 'eslint'
import { expect, test } from 'bun:test'

const eslint = new ESLint({ cwd: new URL('..', import.meta.url).pathname })
const refusedBy = async (code: string, filePath: string) => {
  const [result] = await eslint.lintText(code, { filePath })
  return result!.messages.map(({ ruleId }) => ruleId)
}

test('the browser storage is reached through one module', async () => {
  for (const [code, rule] of [
    ["localStorage.getItem('a')", 'no-restricted-globals'],
    ["sessionStorage.getItem('a')", 'no-restricted-globals'],
    ["window.localStorage.getItem('a')", 'no-restricted-properties'],
    ["window.sessionStorage.getItem('a')", 'no-restricted-properties'],
    ['globalThis.localStorage.clear()', 'no-restricted-properties'],
    ['globalThis.sessionStorage.clear()', 'no-restricted-properties'],
  ] as const) {
    for (const file of ['src/app/features/board/stream.tsx', 'src/app/lib/drafts.ts', 'src/app/editor/keys.ts', 'src/server/app.ts']) expect(await refusedBy(code, file)).toEqual([rule])
    expect(await refusedBy(code, 'src/app/lib/storage.ts')).toEqual([])
  }
})

test('a screen, a component, and a feature read the server through the data layer', async () => {
  const api = "import { api } from '../../lib/api.js'\napi()"
  const query = "import { queries } from '../lib/query.js'\nqueries()"
  expect(await refusedBy(api, 'src/app/features/board/stream.tsx')).toEqual(['no-restricted-imports'])
  expect(await refusedBy(query, 'src/app/screens/board.tsx')).toEqual(['no-restricted-imports'])
  expect(await refusedBy(query, 'src/app/components/post.tsx')).toEqual(['no-restricted-imports'])
  expect(await refusedBy(query, 'src/app/components/ui/button.tsx')).toEqual(['no-restricted-imports'])
  expect(await refusedBy(query, 'src/app/data/board.ts')).toEqual([])
  expect(await refusedBy(query, 'src/app/components/actor-card.tsx')).toEqual(['no-restricted-imports'])
})

test('a base control knows no feature and no data', async () => {
  for (const from of ['../../features/shell/header.js', '../../data/board.js']) {
    expect(await refusedBy(`import { it } from '${from}'\nit()`, 'src/app/components/ui/button.tsx')).toEqual(['no-restricted-imports'])
    expect(await refusedBy(`import { it } from '${from}'\nit()`, 'src/app/components/post.tsx')).toEqual([])
  }
})

test('the shared code and the editor run without React', async () => {
  for (const file of ['src/shared/known.ts', 'src/shared/tree.ts', 'src/app/editor/keys.ts']) {
    for (const from of ['react', 'react-dom/client']) expect(await refusedBy(`import { it } from '${from}'\nit()`, file)).toEqual(['no-restricted-imports'])
  }
  expect(await refusedBy("import { it } from './api.js'\nit()", 'src/app/editor/keys.ts')).toEqual(['no-restricted-imports'])
  expect(await refusedBy("import { it } from 'react'\nit()", 'src/app/lib/selected.ts')).toEqual([])
})
