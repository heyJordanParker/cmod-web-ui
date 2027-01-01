import { useState } from 'react'
import { type BoardMessage } from '../../shared/board.js'
import { actorsOf, agentOfActor, isYou, reactedLine, youFirst } from '../../shared/reactions.js'
import { useAgentNames } from '../lib/directs.js'
import { cn } from '../lib/utils.js'
import { AgentTile } from './agent-look.js'
import { glyphs, sheetPopup, useReact } from './message-actions.js'
import { Initial, pressable, useLongPress } from './post.js'
import { Dialog, DialogPopup, DialogTitle } from './ui/dialog.js'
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
    <div className="mt-1 flex items-center gap-1">
      {entries.map(({ emoji, actors }) => (
        <ReactionButton key={emoji} emoji={emoji} count={actors.length} isMine={actors.some(isYou)} line={reactedLine(namesOf(actors), emoji)} onToggle={() => react.mutate({ emoji, remove: actors.some(isYou) })} onHold={() => setSheetOpen(emoji)} />
      ))}
      {isSheetOpen !== undefined && <ReactorsSheet entries={entries} namesOf={namesOf} open={isSheetOpen} onPick={setSheetOpen} />}
    </div>
  )
}

/** A reaction, which names who gave it when pointed at, and on a phone when held. */
function ReactionButton({ emoji, count, isMine, line, onToggle, onHold }: { readonly emoji: string; readonly count: number; readonly isMine: boolean; readonly line: string; readonly onToggle: () => void; readonly onHold: () => void }) {
  const hold = useLongPress(onHold)
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={line}
            {...hold.handlers}
            onClick={(event) => {
              event.stopPropagation()
              if (!hold.wasPressed()) onToggle()
            }}
            className={cn('rounded-full border px-1.5 text-xs', pressable, isMine ? 'border-primary/50 bg-primary/10' : 'border-border')}
          />
        }
      >
        {glyphOf(emoji)} {count}
      </TooltipTrigger>
      <TooltipPopup className="max-w-56">
        <span className="flex flex-col items-center gap-1.5 py-1.5 text-center">
          <span className="text-3xl leading-none">{glyphOf(emoji)}</span>
          {line}
        </span>
      </TooltipPopup>
    </Tooltip>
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
              {isYou(actor) ? <Initial name="Jordan" isPerson size="small" /> : <AgentTile id={agentOfActor(actor)} size="small" />}
              {names[at]}
            </div>
          ))}
        </div>
      </DialogPopup>
    </Dialog>
  )
}
