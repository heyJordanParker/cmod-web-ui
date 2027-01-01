import { useState } from 'react'
import { type BoardMessage } from '../../shared/board.js'
import { actorsOf, agentOfActor, isYou, reactedLine, reactorsLine, youFirst } from '../../shared/reactions.js'
import { useAgentNames } from '../lib/directs.js'
import { cn } from '../lib/utils.js'
import { ActorTile } from './agent-look.js'
import { glyphs, sheetPopup, useReact } from './message-actions.js'
import { pressable, useLongPress } from './post.js'
import { SmilePlus } from 'lucide-react'
import { Dialog, DialogPopup, DialogTitle } from './ui/dialog.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/menu.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

const glyphOf = (emoji: string) => glyphs[emoji] ?? `:${emoji}:`

export function Reactions({ message }: { readonly message: BoardMessage }) {
  const react = useReact(message)
  const nameOf = useAgentNames()
  const [isSheetOpen, setSheetOpen] = useState<string>()
  const entries = Object.entries(message.reactions)
    .filter(([emoji]) => emoji !== 'eyes')
    .map(([emoji, value]) => ({ emoji, actors: youFirst(actorsOf(value)) }))
    .filter(({ actors }) => actors.length > 0)
  if (entries.length === 0) return null
  const namesOf = (actors: readonly string[]) => actors.map((actor) => (isYou(actor) ? 'You' : nameOf(agentOfActor(actor))))
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {entries.map(({ emoji, actors }) => (
        <ReactionButton key={emoji} emoji={emoji} count={actors.length} isMine={actors.some(isYou)} names={namesOf(actors)} onToggle={() => react.mutate({ emoji, remove: actors.some(isYou) })} onHold={() => setSheetOpen(emoji)} />
      ))}
      <AddReaction given={entries.filter(({ actors }) => actors.some(isYou)).map(({ emoji }) => emoji)} onPick={(emoji) => react.mutate({ emoji, remove: false })} />
      {isSheetOpen !== undefined && <ReactorsSheet entries={entries} namesOf={namesOf} open={isSheetOpen} onPick={setSheetOpen} />}
    </div>
  )
}

/** A reaction as Slack draws it: a press adds yours or takes it back, and pointing at it, or holding it on a phone, names who gave it. */
function ReactionButton({ emoji, count, isMine, names, onToggle, onHold }: { readonly emoji: string; readonly count: number; readonly isMine: boolean; readonly names: readonly string[]; readonly onToggle: () => void; readonly onHold: () => void }) {
  const hold = useLongPress(onHold)
  const said = reactedLine(names, emoji)
  return (
    <Tooltip>
      <TooltipTrigger
        delay={300}
        render={
          <button
            type="button"
            aria-label={said}
            aria-pressed={isMine}
            {...hold.handlers}
            onClick={(event) => {
              event.stopPropagation()
              if (!hold.wasPressed()) onToggle()
            }}
            className={cn(reactionPill, pressable, isMine ? 'border-primary/50 bg-primary/15 hover:bg-primary/20' : 'border-transparent bg-foreground/6 hover:border-border hover:bg-foreground/10')}
          />
        }
      >
        <span className="text-sm leading-none">{glyphOf(emoji)}</span>
        <span className={isMine ? 'font-medium text-primary' : 'text-muted-foreground'}>{count}</span>
      </TooltipTrigger>
      <TooltipPopup className="max-w-56">
        <span className="flex flex-col items-center gap-1.5 py-1.5 text-center">
          <span className="text-3xl leading-none">{glyphOf(emoji)}</span>
          <span>
            <span className="font-medium text-foreground">{reactorsLine(names)}</span>
            <span className="text-muted-foreground"> reacted with :{emoji}:</span>
          </span>
        </span>
      </TooltipPopup>
    </Tooltip>
  )
}

const reactionPill = 'inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs tabular-nums transition-colors'

/** Slack's button after the reactions, which adds one more. */
function AddReaction({ given, onPick }: { readonly given: readonly string[]; readonly onPick: (emoji: string) => void }) {
  const left = Object.entries(glyphs).filter(([emoji]) => !given.includes(emoji))
  if (left.length === 0) return null
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          delay={300}
          render={<DropdownMenuTrigger render={<button type="button" aria-label="Add reaction" onClick={(event) => event.stopPropagation()} className={cn(reactionPill, 'border-transparent bg-foreground/6 text-muted-foreground hover:border-border hover:bg-foreground/10 hover:text-foreground')} />} />}
        >
          <SmilePlus className="size-3.5" />
        </TooltipTrigger>
        <TooltipPopup>Add reaction</TooltipPopup>
      </Tooltip>
      <DropdownMenuContent align="start" className="flex-row">
        <div className="flex gap-0.5">
          {left.map(([emoji, glyph]) => (
            <DropdownMenuItem key={emoji} onClick={() => onPick(emoji)} className="justify-center px-1.5 text-base">
              {glyph}
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type Reacted = { readonly emoji: string; readonly actors: readonly string[] }

/** Slack's sheet on a phone: each reaction on top, and who gave the one picked under it. */
function ReactorsSheet({ entries, namesOf, open, onPick }: { readonly entries: readonly Reacted[]; readonly namesOf: (actors: readonly string[]) => readonly string[]; readonly open: string | undefined; readonly onPick: (emoji: string | undefined) => void }) {
  const picked = entries.find(({ emoji }) => emoji === open) ?? entries[0]
  const names = picked === undefined ? [] : namesOf(picked.actors)
  return (
    <Dialog open={open !== undefined} onOpenChange={(isOpen) => !isOpen && onPick(undefined)}>
      <DialogPopup
        variant="solid"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={false}
        className={sheetPopup}
      >
        <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-muted-foreground/30" aria-hidden />
        <DialogTitle className="sr-only">Reactions</DialogTitle>
        <div className="flex gap-2 overflow-x-auto px-2 pb-2">
          {entries.map(({ emoji, actors }) => (
            <button key={emoji} type="button" aria-pressed={emoji === picked?.emoji} onClick={() => onPick(emoji)} className={cn('rounded-full border px-3 py-1 text-[15px]', emoji === picked?.emoji ? 'border-primary/50 bg-primary/10' : 'border-border')}>
              {glyphOf(emoji)} {actors.length}
            </button>
          ))}
        </div>
        <div className="max-h-[50dvh] overflow-y-auto">
          {picked?.actors.map((actor, at) => (
            <div key={actor} className="flex items-center gap-3 px-3 py-2.5 text-[15px]">
              <ActorTile actor={isYou(actor) ? { kind: 'person', account: actor, name: 'Jordan' } : { kind: 'agent', id: agentOfActor(actor) }} size="small" />
              {names[at]}
            </div>
          ))}
        </div>
      </DialogPopup>
    </Dialog>
  )
}
