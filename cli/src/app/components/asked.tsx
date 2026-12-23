import { createContext, use, useState, type ComponentProps, type ReactNode, type SyntheticEvent } from 'react'
import { Dialog } from './ui/dialog.js'

const Asked = createContext<{ readonly isOpen: boolean; readonly onClosed: () => void }>({ isOpen: true, onClosed: () => undefined })

/** Keeps the dialog inside it until it has moved out, so a screen can stop asking at once. */
export function Asking({ children }: { readonly children: ReactNode }) {
  const isOpen = children !== null && children !== undefined && children !== false
  const [held, setHeld] = useState<ReactNode>(null)
  if (isOpen && held !== children) setHeld(children)
  return <Asked value={{ isOpen, onClosed: () => setHeld(null) }}>{isOpen ? children : held}</Asked>
}

/** An answered dialog is still on screen while it moves out, so it takes no second answer, from a pointer or a key. */
export function AskedDialog(props: Omit<ComponentProps<typeof Dialog>, 'open' | 'onOpenChangeComplete'>) {
  const { isOpen, onClosed } = use(Asked)
  const refuse = isOpen
    ? undefined
    : (event: SyntheticEvent) => {
        event.preventDefault()
        event.stopPropagation()
      }
  return (
    <div className="contents" onClickCapture={refuse} onSubmitCapture={refuse} onKeyDownCapture={refuse}>
      <Dialog {...props} open={isOpen} onOpenChangeComplete={(open) => !open && onClosed()} />
    </div>
  )
}
