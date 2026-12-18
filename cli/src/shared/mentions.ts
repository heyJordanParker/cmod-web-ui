export type Mentionable = { readonly id: string; readonly title: string; readonly lastAt: string }

const code = /(```[\s\S]*?```|`[^`\n]*`)/
const exact = /@\[person\+([^\]\s]+)\]/g
const handle = /(?<![\w@.-])@([0-9a-f]{8})(?![\w-])/g

export const mentionHref = '#mention/'

const outsideCode = (text: string, change: (part: string) => string) =>
  text
    .split(code)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('')

export const linkMentions = (text: string): string =>
  outsideCode(text, (part) => part.replace(exact, (_, id: string) => `[@${id}](${mentionHref}${id})`).replace(handle, (_, id: string) => `[@${id}](${mentionHref}${id})`))

export const sessionOf = <Each extends Mentionable>(id: string, sessions: readonly Each[]): Each | undefined => {
  const matching = sessions.filter((session) => session.id.slice(0, 8) === id.slice(0, 8))
  return matching.sort((a, b) => b.lastAt.localeCompare(a.lastAt))[0]
}

export const nameOf = (id: string, sessions: readonly Mentionable[]): string => sessionOf(id, sessions)?.title ?? id.slice(0, 8)

export const plainMentions = (text: string, sessions: readonly Mentionable[]): string =>
  text.replace(exact, (_, id: string) => `@${nameOf(id, sessions)}`).replace(handle, (whole, id: string) => (sessionOf(id, sessions) === undefined ? whole : `@${nameOf(id, sessions)}`))

export const isTypeable = (title: string) => /^\S+$/.test(title) && !title.startsWith('@[')

export const newestByTitle = <Each extends Mentionable>(sessions: readonly Each[]): Each[] => {
  const newest = new Map<string, Each>()
  for (const session of sessions) {
    const known = newest.get(session.title)
    if (known === undefined || session.lastAt > known.lastAt) newest.set(session.title, session)
  }
  return [...newest.values()]
}

const escaped = (title: string) => title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const encodeMentions = (text: string, sessions: readonly Mentionable[]): string => {
  const titled = newestByTitle(sessions).filter((session) => isTypeable(session.title))
  if (titled.length === 0) return text
  const byTitle = new Map(titled.map((session) => [session.title, session.id]))
  const titles = [...byTitle.keys()].sort((a, b) => b.length - a.length).map(escaped)
  const typed = new RegExp(`(?<![\\w@])@(${titles.join('|')})(?![\\w#-])`, 'g')
  return outsideCode(text, (part) => part.replace(typed, (_, title: string) => `@[person+${byTitle.get(title)}]`))
}

export const typingMention = (before: string): string | undefined => /(?:^|\s)@([^\s@]*)$/.exec(before)?.[1]

export const mentionable = <Each extends Mentionable>(query: string, sessions: readonly Each[]): Each[] => {
  const wanted = query.toLowerCase()
  return newestByTitle(sessions)
    .filter((session) => session.title.toLowerCase().includes(wanted))
    .sort((a, b) => Number(!a.title.toLowerCase().startsWith(wanted)) - Number(!b.title.toLowerCase().startsWith(wanted)) || b.lastAt.localeCompare(a.lastAt))
    .slice(0, 8)
}

export const insertedMention = (session: Mentionable) => (isTypeable(session.title) ? `@${session.title} ` : `@[person+${session.id}] `)
