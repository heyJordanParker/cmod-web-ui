import { registerCustomLanguage } from '@pierre/diffs'
import type { LanguageRegistration } from 'shiki'
import { reads } from './reading.js'

/** PHP#'s own grammar, which `bun install` downloads from its newest release. */
const sharp = async () => ({ default: [(await import('../../../build/sharp.tmLanguage.json')).default as unknown as LanguageRegistration] })

registerCustomLanguage('sharp', sharp, ['sharp'])

const theme = 'github-dark-default'

/**
 * Shiki stops coloring a line after 500 ms. A language's first line also waits for its grammar to compile, so on a
 * busy computer that limit left plain code, for as long as the page was open. A short line always ends by itself.
 */
const timeLimitOf = (code: string) => (code.split('\n').some((line) => line.length > 1000) ? 500 : 0)

const maxHighlighted = 300

const highlighted = new Map<string, Promise<string>>()

export const highlight = (code: string, language: string) => {
  const key = `${language}\n${code}`
  const known = highlighted.get(key)
  if (known !== undefined) return known
  const made = import('shiki').then(async ({ bundledLanguages, getSingletonHighlighter }) => {
    if (language !== 'sharp' && !(language in bundledLanguages)) throw new Error(`${language} has no grammar`)
    const highlighter = await getSingletonHighlighter({ themes: [theme], langs: [language === 'sharp' ? sharp : language] })
    return reads(
      code,
      () => highlighter.codeToHtml(code, { lang: language, theme, tokenizeTimeLimit: timeLimitOf(code) }),
      () => {
        throw new Error(`a page ended while it colored this ${language}`)
      },
    )
  })
  if (highlighted.size >= maxHighlighted) highlighted.delete(highlighted.keys().next().value ?? '')
  highlighted.set(key, made)
  return made
}
