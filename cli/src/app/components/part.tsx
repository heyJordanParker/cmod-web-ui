import { Component, type ReactNode } from 'react'
import type { PlainLine } from '../../shared/plain.js'
import { useDraft } from '../lib/drafts.js'
import { tellFault } from '../lib/faults.js'
import { cn } from '../lib/utils.js'

type PartProps = {
  readonly name: string
  /** What the part draws. Another one is drawn again after an error. */
  readonly of?: unknown
  /** Everything the part holds, drawn with none of its code. */
  readonly plain: () => ReactNode
  readonly children: ReactNode
}

type PartState = { readonly of: unknown; readonly isFailed: boolean }

/** A part of a screen. An error while it draws ends in it, and its plain form stands in its place. */
export class Part extends Component<PartProps, PartState> {
  override state: PartState = { of: this.props.of, isFailed: false }

  static getDerivedStateFromError(): Partial<PartState> {
    return { isFailed: true }
  }

  static getDerivedStateFromProps({ of }: PartProps, state: PartState): PartState | null {
    return Object.is(of, state.of) ? null : { of, isFailed: false }
  }

  override componentDidCatch(error: unknown, { componentStack }: { readonly componentStack?: string | null }): void {
    tellFault(this.props.name, error, componentStack ?? '')
  }

  override render(): ReactNode {
    return this.state.isFailed ? this.props.plain() : this.props.children
  }
}

const lineClass = 'block whitespace-pre-wrap [overflow-wrap:anywhere]'

export const PlainText = ({ text }: { readonly text: string }) => <span className={cn(lineClass, 'text-[15px] leading-[1.46668] text-foreground')}>{text}</span>

export function PlainLines({ lines, className }: { readonly lines: readonly PlainLine[]; readonly className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 px-4 py-3 text-[15px] leading-[1.46668] text-foreground md:px-5', className)}>
      {lines.map(({ text, to }, at) =>
        to === undefined ? (
          <span key={at} className={lineClass}>
            {text}
          </span>
        ) : (
          <a key={at} href={to} className={cn(lineClass, 'hover:underline')}>
            {text}
          </a>
        ),
      )}
    </div>
  )
}

/** A draft in a plain text box. Return sends the form around it, as in the message box. */
export function PlainBox({ draft, label }: { readonly draft: string; readonly label: string }) {
  const { text, setText } = useDraft(draft)
  return (
    <textarea
      value={text}
      aria-label={label}
      placeholder={label}
      rows={3}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || matchMedia('(pointer: coarse)').matches) return
        event.preventDefault()
        event.currentTarget.form?.requestSubmit()
      }}
      className="message-box max-h-72 min-h-12 w-full resize-none overflow-y-auto bg-transparent px-1.5 outline-none placeholder:text-muted-foreground/70"
    />
  )
}

/** A draft with nothing but its plain box and its button. */
export function PlainComposer({ draft, label, action, onSend }: { readonly draft: string; readonly label: string; readonly action: string; readonly onSend: (text: string) => void }) {
  const { text } = useDraft(draft)
  return (
    <form
      className="shrink-0 px-4 py-3 md:px-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() !== '') onSend(text)
      }}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-2 rounded-xl border border-input bg-card p-2 focus-within:border-primary/60">
        <PlainBox draft={draft} label={label} />
        <button type="submit" disabled={text.trim() === ''} className="self-end rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
          {action}
        </button>
      </div>
    </form>
  )
}
