import { useQuery } from '@tanstack/react-query'
import { lookOf } from '../../shared/looks.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

/** Herdr's colors for a role, lighter than an agent's tile, because the word is small. */
const shades: Readonly<Record<string, string>> = { orange: '#c77d48', yellow: '#ca9849', green: '#529e72', blue: '#379ad3', purple: '#9d68d3', pink: '#d15796', red: '#df5452' }

/** The roles of the agent a session or an author runs as, in its file's order, as Herdr's row draws them. They stand on the name's line, and wrap under it only where the line can not hold them, so every role shows at every width. */
export function RoleBadges({ id }: { readonly id: string }) {
  const looks = useShown(queries.looks()).data
  const roles = useQuery(queries.roles()).data
  const agent = looks === undefined ? undefined : lookOf(looks, id)
  if (agent?.roles === undefined || agent.roles.length === 0 || roles === undefined) return null
  return (
    <span className="flex max-w-full flex-wrap gap-1 self-center">
      {agent.roles.map((name) => {
        const named = roles.filter((role) => role.name === name)
        const shade = shades[(named.find((role) => role.project === agent.project) ?? named.find((role) => role.project === null))?.color ?? ''] ?? '#9b9b9b'
        return (
          <span key={name} className="flex h-3.5 shrink-0 items-center rounded-[4px] px-1 text-[10px] leading-none font-medium" style={{ color: shade, backgroundColor: `${shade}24` }}>
            {name}
          </span>
        )
      })}
    </span>
  )
}
