import parser from '@babel/eslint-parser'
import regexp from 'eslint-plugin-regexp'

const isFunction = (node) => /Function/.test(node.type)
const nameOf = (node) => node.id?.name ?? (node.parent?.type === 'VariableDeclarator' && node.parent.id.type === 'Identifier' ? node.parent.id.name : undefined)

const noSelfCall = {
  create: (context) => ({
    CallExpression: (node) => {
      if (node.callee.type !== 'Identifier') return
      const isInside = context.sourceCode.getAncestors(node).some((each) => isFunction(each) && nameOf(each) === node.callee.name)
      if (isInside) context.report({ node, message: `${node.callee.name} calls itself, so a text decides how often it runs. Go once through a list, or through walk() for a tree.` })
    },
  }),
}

/** The code that reads a text a person typed or an agent wrote. A search in it goes once through a list it was given, so it always ends. */
const shared = ['row-step', 'known', 'near', 'direct', 'walk', 'mentions', 'answers', 'fence-diff', 'attachments', 'quotes', 'labels', 'picks', 'project', 'rows', 'artifacts', 'typed', 'skills']
const app = ['draft', 'text', 'selected', 'tag', 'tag-words', 'leave-block', 'named-link', 'clipboard', 'reading', 'storage']

/** The message box: each of its files. */
const editor = ['attached', 'changes', 'content', 'guard', 'look', 'open-box', 'outside', 'paste', 'types', 'keys', 'quote', 'styling', 'suggestions', 'tags']

/** What a reader may import besides another one: the shapes of what the server sends. */
const shapes = ['board', 'schemas']

export default [
  {
    files: [`src/shared/{${shared.join(',')}}.ts`, `src/app/lib/{${app.join(',')}}.ts`, 'src/app/editor/**/*.ts'],
    linterOptions: { noInlineConfig: true },
    languageOptions: { parser, parserOptions: { requireConfigFile: false, babelOptions: { parserOpts: { plugins: ['typescript'] } } } },
    plugins: { app: { rules: { 'no-self-call': noSelfCall } }, regexp },
    rules: {
      'app/no-self-call': 'error',
      'no-use-before-define': ['error', { functions: true, variables: true }],
      'no-restricted-syntax': ['error', ...['WhileStatement', 'DoWhileStatement', 'ForStatement'].map((selector) => ({ selector, message: 'Go once through a list with for of, so the search ends.' }))],
      'no-restricted-imports': ['error', { patterns: [{ regex: `^\\.{1,2}/(?!(?:.*/)?(?:${[...shared, ...app, ...editor, ...shapes].join('|')})\\.js$)`, message: 'A reader of a text imports readers alone, so each search it runs is under this rule. Add the file to the list in eslint.config.js.' }] }],
      'regexp/no-super-linear-backtracking': ['error', { report: 'potential' }],
      'regexp/no-super-linear-move': ['error', { report: 'potential' }],
    },
  },
  { files: ['src/shared/walk.ts'], rules: { 'no-restricted-syntax': 'off' } },
]
