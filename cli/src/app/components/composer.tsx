import type { ReactNode } from 'react'
import { cn } from '../lib/utils.js'
import { AttachedFiles, type Attachments } from './attach.js'
import { MessageBox, type MessageBoxProps } from './message-box.js'

/** The one editor of the app: the frame, the message box, its files, and the row of buttons under them. Every place a person writes a message in draws it. */
export function Composer({ attached, top, children, isFramed = false, ...box }: MessageBoxProps & { readonly attached: Attachments; /** What stands on it, such as quick answers. */ readonly top?: ReactNode; /** Its row of buttons. */ readonly children?: ReactNode; /** Whether the window around it is its frame already. */ readonly isFramed?: boolean }) {
  return (
    <div data-message-card {...attached.zone} className={cn('flex min-h-0 shrink-0 flex-col', !isFramed && 'rounded-xl border border-input bg-card focus-within:border-ring', attached.isOver && 'border-foreground/30 bg-foreground/6')}>
      {top}
      <div className={cn('flex min-h-0 flex-col', !isFramed && 'gap-2 p-2')}>
        <MessageBox {...box} attached={attached} />
        {isFramed ? <div className="px-4 pb-4 empty:hidden"><AttachedFiles attached={attached} /></div> : <AttachedFiles attached={attached} />}
        {children !== undefined && <div className="flex items-center justify-end gap-2">{children}</div>}
      </div>
    </div>
  )
}
