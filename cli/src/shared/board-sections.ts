import type { Section } from './board.js'

export const baseSection = 'channels'

/** The section of direct messages. The layout keeps only its place. */
export const directSection = 'direct-messages'

/** Every section in its order. A new one is on top, and Direct messages is under Channels until the person moves either. */
export function sectionsOf(saved: readonly Section[], names: readonly string[]): Section[] {
  const known = new Set(names)
  const placed = new Set(saved.flatMap((section) => section.channels))
  const own = [{ id: baseSection, name: 'Channels', channels: [] }, { id: directSection, name: 'Direct messages', channels: [] }]
  const all = [...saved, ...own.filter(({ id }) => !saved.some((section) => section.id === id))]
  return all.map((section) => ({
    ...section,
    channels: section.id === directSection ? [] : [...section.channels.filter((channel) => known.has(channel)), ...(section.id === baseSection ? names.filter((channel) => !placed.has(channel)) : [])],
  }))
}

export function moved(sections: readonly Section[], channel: string, to: string, before: string | null): Section[] {
  return sections.map((section) => {
    const rest = section.channels.filter((each) => each !== channel)
    if (section.id !== to) return { ...section, channels: rest }
    const at = before === null ? -1 : rest.indexOf(before)
    return { ...section, channels: at === -1 ? [...rest, channel] : [...rest.slice(0, at), channel, ...rest.slice(at)] }
  })
}

/** The sections once this one took the place of another, which moves over for it. */
export function sectionMoved(sections: readonly Section[], id: string, over: string): Section[] {
  const [from, to] = [sections.findIndex((each) => each.id === id), sections.findIndex((each) => each.id === over)]
  const section = sections[from]
  return section === undefined || to === -1 ? [...sections] : sections.toSpliced(from, 1).toSpliced(to, 0, section)
}
