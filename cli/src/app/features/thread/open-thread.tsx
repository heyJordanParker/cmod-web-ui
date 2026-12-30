import { Part } from '../../components/part.js'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { PlainThread } from '../../components/plain-screen.js'
import { threadBefore } from '../../lib/panes.js'
import { type Move } from '../../lib/screen-motion.js'
import { Pane } from '../../components/pane.js'
import { type InActivity } from './thread-bar.js'
import { ThreadPane } from './thread-pane.js'

export function OpenThread({ id, onClose, inbox, move, isWriting = true }: { /** False when the keys that walk a list opened it, so they go on walking. */ readonly isWriting?: boolean; readonly move?: Move; readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity }) {
  const { at } = useSearch({ strict: false }) as { readonly at?: string }
  const navigate = useNavigate()
  /** The thread that was read before this one comes back where it stood. Without one, the screen closes this one. */
  const close = () => {
    const address = threadBefore()
    if (address === undefined) return onClose()
    void navigate({ href: address })
  }
  return (
    <Pane name="thread" raisedBy={`${id} ${at ?? ''}`} onClose={close} move={move}>
      <Part key={id} name="a thread" of={id} plain={() => <PlainThread id={id} onClose={close} />}>
        <ThreadPane id={id} onClose={close} inbox={inbox} isWriting={isWriting} />
      </Part>
    </Pane>
  )
}
