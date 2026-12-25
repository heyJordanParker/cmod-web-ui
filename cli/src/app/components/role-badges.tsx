import { useQuery } from '@tanstack/react-query'
import { lookOf } from '../../shared/looks.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

/** Herdr's colors for a role, lighter than an agent's tile, because the word is small. */
const shades: Readonly<Record<string, string>> = { orange: '#c77d48', yellow: '#ca9849', green: '#529e72', blue: '#379ad3', purple: '#9d68d3', pink: '#d15796', red: '#df5452' }

/** The roles of the agent a session or an author runs as, in its file's order, as Herdr's row draws them. The name beside them comes first: a role that does not fit whole wraps out of sight. */
export function RoleBadges({ id }: { readonly id: string }) {
  const looks = useShown(queries.looks()).data
  const roles = useQuery(queries.roles()).data
  const agent = looks === undefined ? undefined : lookOf(looks, id)
  if (agent?.roles === undefined || agent.roles.length === 0 || roles === undefined) return null
  return (
    <span title={agent.roles.join(', ')} className="flex h-3.5 min-w-0 shrink-[1000000] flex-wrap gap-x-1 self-center overflow-hidden before:-mr-1 before:h-3.5 before:w-0 before:content-['']">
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
