import { useState } from 'react'
import { AskedDialog } from './asked.js'
import { Button } from './ui/button.js'
import { DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

export const pathOf = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '')

export function ChannelNameDialog({ title, description, initial, action, onDone }: { readonly title: string; readonly description: string; readonly initial: string; readonly action: string; readonly onDone: (name: string | null) => void }) {
  const [name, setName] = useState(initial)
  const path = pathOf(name)
  return (
    <AskedDialog onOpenChange={(open) => !open && onDone(null)}>
      <DialogPopup className="max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (path !== '') onDone(path)
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. launch-plans" />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onDone(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={path === ''}>
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </AskedDialog>
  )
}

export function ConfirmDialog({ title, description, action, onDone }: { readonly title: string; readonly description: string; readonly action: string; readonly onDone: (isConfirmed: boolean) => void }) {
  return (
    <AskedDialog onOpenChange={(open) => !open && onDone(false)}>
      <DialogPopup className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onDone(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={() => onDone(true)}>
            {action}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </AskedDialog>
  )
}
