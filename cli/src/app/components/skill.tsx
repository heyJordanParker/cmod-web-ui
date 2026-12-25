import { useQuery } from '@tanstack/react-query'
import { createContext, useContext, useMemo } from 'react'
import { readersOf, skillsFor, type Audience, type Reader, type Skills } from '../../shared/skills.js'
import { useNames } from '../lib/names.js'
import { useDirectory } from './mention.js'
import { queries } from '../lib/query.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

type Known = { readonly names: ReadonlyMap<string, readonly Reader[]>; readonly readers: readonly Reader[]; readonly skills: Skills | undefined }

const none: Known = { names: new Map(), readers: [], skills: undefined }

/** The Skills a text's readers can run, worked out for each text it is asked. */
export function useSkillsIn({ session, place, agent, channel }: Audience): (text: string) => ReadonlyMap<string, unknown> {
  const skills = useQuery(queries.skills()).data
  const sessions = useNames()
  const directory = useDirectory()
  return (text) => (skills === undefined || !text.includes('/') ? none.names : skillsFor(readersOf(text, { session, place, agent, channel }, skills, sessions, directory), { session, place }, skills))
}

/** The Skills the readers of a text can run. A text with no slash reads none. */
export function useSkillsOf(text: string, { session, place, agent, channel }: Audience): Known {
  const skills = useQuery(queries.skills()).data
  const sessions = useNames()
  const directory = useDirectory()
  const asked = text.includes('/') ? text : ''
  const readers = useMemo(() => (skills === undefined || asked === '' ? none.readers : readersOf(asked, { session, place, agent, channel }, skills, sessions, directory)), [asked, session, agent, channel, place?.machine, place?.folder, skills, sessions, directory])
  const key = readers.map((reader) => `${reader.machine}\n${reader.folder}\n${reader.name ?? ''}`).join('\n\n')
  return useMemo(() => (skills === undefined || readers.length === 0 ? none : { names: skillsFor(readers, { session, place }, skills), readers, skills }), [key, skills, session === undefined && place === undefined])
}

/** The Skills a `/name` in the text around it can name. */
export const SkillNames = createContext<ReadonlyMap<string, unknown>>(none.names)

export const useSkillNames = () => useContext(SkillNames)

export function SkillChip({ name }: { readonly name: string }) {
  const description = useQuery(queries.skills()).data?.descriptions[name] ?? ''
  const chip = <span className="cursor-default rounded-[5px] bg-primary/12 px-1 font-medium whitespace-nowrap text-primary">/{name}</span>
  if (description === '') return chip
  return (
    <Tooltip>
      <TooltipTrigger render={chip} />
      <TooltipPopup side="top" align="start" className="max-w-96 text-[13px]">
        <span className="line-clamp-6 py-0.5">{description}</span>
      </TooltipPopup>
    </Tooltip>
  )
}
