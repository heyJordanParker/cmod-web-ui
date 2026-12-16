import { useQuery } from '@tanstack/react-query'
import { Header } from '../components/shell.js'
import { PartView } from '../drawn/part.js'
import { queries } from '../lib/query.js'
import { computerRoute } from '../router.js'

export function ComputerScreen() {
  const { mod, view } = computerRoute.useParams()
  const computer = useQuery(queries.computer())
  const part = computer.data?.find((each) => each.mod === mod && each.id === view)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="truncate font-semibold">{part?.title ?? view}</h1>
        <span className="text-xs text-faint">{mod} · This computer</span>
      </Header>
      {part === undefined ? <div className="flex flex-1 items-center justify-center text-muted">{computer.isPending ? 'Reading the views of this computer…' : `${mod} shows no view ${view} on this computer now.`}</div> : <PartView key={`${mod}/${view}`} place={part.place} part={part} />}
    </div>
  )
}
