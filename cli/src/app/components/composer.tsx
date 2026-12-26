import type { ReactNode } from 'react'
import { cn } from '../lib/utils.js'
import { AttachedFiles, type Attachments } from './attach.js'
import { MessageBox, type MessageBoxProps } from './message-box.js'

/** The one editor of the app: the frame, the message box, its files, and the row of buttons under them. Every place a person writes a message in draws it. */
export function Composer({ attached, top, isWindow = false, children, ...box }: MessageBoxProps & { readonly attached: Attachments; /** What stands on it, such as quick answers. */ readonly top?: ReactNode; /** Whether the window it fills is its frame. */ readonly isWindow?: boolean; /** Its row of buttons. */ readonly children?: ReactNode }) {
  return (
    <div data-message-card {...attached.zone} className={cn('flex flex-col', isWindow ? 'min-h-0' : 'shrink-0 rounded-xl border border-input bg-card focus-within:border-primary/60', attached.isOver && (isWindow ? 'bg-primary/5' : 'border-primary bg-primary/5'))}>
      {top}
      <div className={cn('flex min-h-0 flex-col gap-2 p-2', isWindow && 'px-3')}>
        <MessageBox {...box} attached={attached} />
        <AttachedFiles attached={attached} />
        {children !== undefined && <div className="flex items-center justify-end gap-2">{children}</div>}
      </div>
    </div>
  )
}
