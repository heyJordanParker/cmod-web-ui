import { timeLabel } from '@cmodjs/core/references.js'
import type { SyntheticEvent } from 'react'
import { useMinute } from '../lib/time.js'
import { cn } from '../lib/utils.js'
import { Popover, PopoverPopup, PopoverTrigger } from './ui/popover.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

function TimeCard({ at }: { readonly at: string }) {
  useMinute()
  const time = new Date(at)
  return (
    <span className="flex flex-col gap-0.5 py-0.5 text-[13px]">
      <span className="font-medium">{time.toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}</span>
      <span className="text-muted-foreground">{time.toISOString().slice(0, 16).replace('T', ' ')} UTC</span>
      <span className="text-muted-foreground">{timeLabel(at)}</span>
    </span>
  )
}

const isTime = (at: string) => !Number.isNaN(Date.parse(at))

/** The hour and minute of a message, for a pointer that rests on it. */
export const ClockTime = ({ at }: { readonly at: string }) => <time dateTime={at}>{isTime(at) ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : at}</time>

/** A row's age. A pointer that rests on it shows the card, and a press still goes to the row. */
export function Age({ at }: { readonly at: string }) {
  useMinute()
  if (!isTime(at)) return <>{at}</>
  return (
    <Tooltip>
      <TooltipTrigger render={<time dateTime={at} />}>{timeLabel(at)}</TooltipTrigger>
      <TooltipPopup side="top">
        <TimeCard at={at} />
      </TooltipPopup>
    </Tooltip>
  )
}

/** The card is drawn outside the row and still sends it its presses, which would open the row. */
const keep = (event: SyntheticEvent) => event.stopPropagation()

/** A time that opens its card, for a pointer that rests on it and for a press. */
export function TimeLabel({ at, className, written }: { readonly at: string; readonly written?: string; readonly className?: string }) {
  useMinute()
  if (!isTime(at)) return <span data-written={written} className={className}>{at}</span>
  return (
    <Popover>
      <PopoverTrigger openOnHover delay={400} nativeButton={false} onClick={keep} render={<time dateTime={at} data-written={written} />} className={cn('cursor-default', className)}>
        {timeLabel(at)}
      </PopoverTrigger>
      <PopoverPopup role="tooltip" tooltipStyle side="top" initialFocus={false} onClick={keep} onPointerDown={keep}>
        <TimeCard at={at} />
      </PopoverPopup>
    </Popover>
  )
}
