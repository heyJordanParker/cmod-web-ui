import { describe, expect, test } from 'bun:test'
import { filesOf } from '../src/shared/fence-diff.js'

const sides = (code: string, options?: Parameters<typeof filesOf>[1]) => filesOf(code, options).map((file) => ({ before: file.deletionLines.join(''), after: file.additionLines.join('') }))

describe('a diff an agent writes becomes the lines before and after', () => {
  test('a changed line, with the space agents put after the sign', () => {
    expect(sides('- - A person reads.\n+ - A person reads and writes.')).toEqual([{ before: '- A person reads.\n', after: '- A person reads and writes.\n' }])
  })

  test('only added lines, and only removed ones', () => {
    expect(sides('+ cmod ui add\n+ cmod ui remove')).toEqual([{ before: '', after: 'cmod ui add\ncmod ui remove\n' }])
    expect(sides('- cmod ui add')).toEqual([{ before: 'cmod ui add\n', after: '' }])
  })

  test('code keeps its indent', () => {
    expect(sides(' if (a) {\n-  old()\n+  fresh()\n }')).toEqual([{ before: 'if (a) {\n  old()\n}\n', after: 'if (a) {\n  fresh()\n}\n' }])
  })

  test('a blank line, and a removed line that itself starts with dashes', () => {
    expect(sides('-one\n\n+two')).toEqual([{ before: 'one\n\n', after: '\ntwo\n' }])
    expect(sides('--- a comment\n+select 1')).toEqual([{ before: '-- a comment\n', after: 'select 1\n' }])
  })

  test('a real patch of two files draws both, and a hunk with no file header draws', () => {
    const patch = 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-one\n+two\ndiff --git a/b.ts b/b.ts\n--- a/b.ts\n+++ b/b.ts\n@@ -1 +1 @@\n-three\n+four'
    expect(filesOf(patch).map((file) => file.name)).toEqual(['a.ts', 'b.ts'])
    expect(sides('@@ -4,2 +4,2 @@\n same\n-old\n+new')).toEqual([{ before: 'same\nold\n', after: 'same\nnew\n' }])
  })

  test('its language comes from the file it names, or from lang', () => {
    expect(filesOf('+a', { title: 'src/app.ts' })[0]?.name).toBe('src/app.ts')
    expect(filesOf('+a', { title: 'One of your replies' })[0]?.name).toBe('diff.md')
    expect(filesOf('+a', { language: 'php' })[0]?.lang).toBe('php')
  })
})
