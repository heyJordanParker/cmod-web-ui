import { ListFilter, Search, X } from 'lucide-react'
import { Header } from '../shell/header.js'
import { Input } from '../../components/ui/input.js'
import { ContextMenu, type Action } from '../../components/ui/context-menu.js'
import { cn } from '../../lib/utils.js'
import { DirectTitle, DirectMenu } from './direct-header.js'
import { useChannelMenu, ChannelMenu } from './channel-menu.js'

export function ChannelHeader({ under, typed, setTyped, direct, isFolded, setEditing, ruleText, channelMenu, directItems, isDynamic, isChanged, channel }: { readonly under: string | undefined; readonly typed: string; readonly setTyped: (q: string) => void; readonly direct: string | undefined; readonly isFolded: boolean; readonly setEditing: (isEditing: boolean) => void; readonly ruleText: string; readonly channelMenu: ReturnType<typeof useChannelMenu>; readonly directItems: readonly Action[]; readonly isDynamic: boolean; readonly isChanged: boolean; readonly channel: string | undefined }) {
  return (
<Header
  className={under}
  actions={
    <div className="flex items-center gap-1.5">
      <label className="flex w-36 items-center rounded-md border border-border bg-card ps-2 focus-within:w-56 focus-within:border-ring max-sm:w-24 max-sm:focus-within:w-40 motion-safe:transition-[width]">
        <Search className="size-3.5 shrink-0 text-muted-foreground/70" />
        <Input nativeInput unstyled size="sm" type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search" aria-label="Search these threads" className="min-w-0 flex-1 text-[13px]" />
        {typed !== '' && (
          <button type="button" aria-label="Clear the search" onClick={() => setTyped('')} className="text-muted-foreground/70 hover:text-foreground">
            <X className="size-3.5" />
          </button>
        )}
      </label>
      {direct === undefined && <button type="button" onClick={() => setEditing(isFolded)} title={ruleText} aria-pressed={!isFolded} className={cn('flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] hover:bg-accent hover:text-foreground', isFolded ? 'text-muted-foreground' : 'bg-accent text-foreground')}>
        <ListFilter className="size-3.5" />
        <span className="max-sm:hidden">Filter</span>
      </button>}
      {direct === undefined ? <ChannelMenu menu={channelMenu} isDynamic={isDynamic} isChanged={isChanged} isSaved={channel !== undefined} /> : <DirectMenu items={directItems} />}
    </div>
  }
>
  <ContextMenu items={direct === undefined ? channelMenu.items : directItems}>
  <h1 className="flex min-w-0 items-center gap-1.5 truncate font-semibold">
    {isDynamic && <ListFilter className="size-4 shrink-0 text-muted-foreground" />}
    {direct === undefined ? <span className="truncate">{channel === undefined ? 'New dynamic channel' : isDynamic ? channel : `#${channel}`}</span> : <DirectTitle agent={direct} />}
  </h1>
  </ContextMenu>
</Header>
  )
}
