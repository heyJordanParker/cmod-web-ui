import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, Cpu, Search, Settings2, SquarePen } from 'lucide-react'
import { openCommandMenu } from '../../components/command-menu.js'
import { PoolMeter } from '../../components/pool-meter.js'
import { useSidebar } from '../../components/ui/sidebar.js'
import { useMeta } from '../../data/settings.js'
import { cn } from '../../lib/utils.js'
import { useIsBehind } from '../../lib/version.js'
import { AgentsNav } from '../agents/agents-nav.js'
import { BoardNav } from './board-sidebar.js'
import { ModeSwitch } from './mode-switch.js'
import { useMode } from './mode.js'

/** T3 Code's update sign, which floats over the end of the sidebar's list. */
function UpdateSign() {
  return (
    <div className="absolute inset-x-2 bottom-2 flex h-9 items-center rounded-control border border-border bg-popover bg-linear-to-r from-accent to-accent text-xs shadow-lg">
      <span className="flex-1 truncate pl-2.5">Update ready</span>
      <button type="button" onClick={() => location.reload()} className="self-stretch pr-2.5 pl-1.5 underline decoration-muted-foreground/60 underline-offset-3 hover:decoration-current">
        Refresh
      </button>
    </div>
  )
}

export function Sidebar() {
  const { setOpenMobile } = useSidebar()
  const onNavigate = () => setOpenMobile(false)
  const meta = useMeta()
  const sections = new Set(meta.data?.sections ?? [])
  const chosen = useMode()
  const mode = sections.has('board') ? chosen : 'agents'
  const isBehind = useIsBehind()
  return (
    <nav className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-2 px-3">
        <Link to={mode === 'board' ? '/board' : '/'} onClick={onNavigate} className="-ml-1 flex items-center gap-2 rounded-control px-1 py-0.5 hover:bg-accent" aria-label={mode === 'board' ? 'Post to the Board' : 'New session'}>
          <img src="/icon.svg" alt="" className="size-5" />
          <span className="font-semibold tracking-tight">cmod</span>
        </Link>
        <Link to={mode === 'board' ? '/board' : '/'} onClick={onNavigate} className="ml-auto rounded-control p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={mode === 'board' ? 'New message' : 'New session'} title={mode === 'board' ? 'New message' : 'New session'}>
          <SquarePen className="size-4" />
        </Link>
      </div>
      <div className="flex px-2 pb-2">
        <button type="button" onClick={openCommandMenu} className="flex flex-1 items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Search className="size-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd className="font-sans text-xs text-muted-foreground/70">⌘K</kbd>
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-3', isBehind && 'scroll-pb-13 mask-b-from-[calc(100%-2.75rem)] mask-b-to-[calc(100%-0.5rem)] pb-13')}>
          {sections.has('board') && <ModeSwitch mode={mode} onNavigate={onNavigate} />}
          {mode === 'board' ? <BoardNav onNavigate={onNavigate} /> : <AgentsNav onNavigate={onNavigate} />}
        </div>
        {isBehind && <UpdateSign />}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-border p-2">
        {sections.has('usage') && <PoolMeter onNavigate={onNavigate} />}
        {meta.data?.v2 === true && (
          <a href={`${location.protocol}//${location.hostname}:47381${location.pathname}${location.search}${location.hash}`} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
            <ArrowLeftRight className="size-4" />
            Switch to v2
          </a>
        )}
        {sections.has('machines') && (
          <Link to="/machines" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
            <Cpu className="size-4" />
            Machines
          </Link>
        )}
        <Link to="/settings" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
          <Settings2 className="size-4" />
          Settings
        </Link>
      </div>
    </nav>
  )
}
