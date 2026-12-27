import type { ReactNode } from 'react'
import { cn } from '../lib/utils.js'
import { AttachedFiles, type Attachments } from './attach.js'
import { MessageBox, type MessageBoxProps } from './message-box.js'

/** The one editor of the app: the frame, the message box, its files, and the row of buttons under them. Every place a person writes a message in draws it. */
export function Composer({ attached, top, children, ...box }: MessageBoxProps & { readonly attached: Attachments; /** What stands on it, such as quick answers. */ readonly top?: ReactNode; /** Its row of buttons. */ readonly children?: ReactNode }) {
  return (
    <div data-message-card {...attached.zone} className={cn('flex min-h-0 shrink-0 flex-col rounded-xl border border-input bg-card focus-within:border-ring', attached.isOver && 'border-foreground/30 bg-foreground/6')}>
      {top}
      <div className={"flex min-h-0 flex-col gap-2 p-2"}>
        <MessageBox {...box} attached={attached} />
        <AttachedFiles attached={attached} />
        {children !== undefined && <div className="flex items-center justify-end gap-2">{children}</div>}
      </div>
    </div>
  )
}
