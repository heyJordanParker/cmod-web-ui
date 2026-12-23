import { registerCustomLanguage } from '@pierre/diffs'
import type { LanguageRegistration } from 'shiki'

/** PHP#'s own grammar, which `bun install` downloads from its newest release. */
const sharp = async () => ({ default: [(await import('../../../build/sharp.tmLanguage.json')).default as unknown as LanguageRegistration] })

registerCustomLanguage('sharp', sharp, ['sharp'])

const theme = 'github-dark-default'

const highlighted = new Map<string, Promise<string>>()

export const highlight = (code: string, language: string) => {
  const key = `${language}\n${code}`
  const known = highlighted.get(key)
  if (known !== undefined) return known
  const made = import('shiki').then(async ({ bundledLanguages, getSingletonHighlighter }) => {
    if (language !== 'sharp' && !(language in bundledLanguages)) throw new Error(`${language} has no grammar`)
    const highlighter = await getSingletonHighlighter({ themes: [theme], langs: [language === 'sharp' ? sharp : language] })
    return highlighter.codeToHtml(code, { lang: language, theme })
  })
  highlighted.set(key, made)
  return made
}
