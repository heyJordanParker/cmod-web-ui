import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { Rule } from '../../shared/board.js'
import { api, read } from '../lib/api.js'
import { readAgain } from '../lib/lists.js'
import { queryClient } from '../lib/query.js'
import { Button } from './ui/button.js'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

const refresh = () => Promise.all([readAgain(['board']), queryClient.invalidateQueries({ queryKey: ['sidebar'] })])

export function useChannelActions() {
  const create = useMutation({ mutationFn: ({ path, rules }: { readonly path: string; readonly rules?: readonly Rule[] }) => read(api.board.channels.$post({ json: { path, ...(rules === undefined ? {} : { rules: [...rules] }) } })), onSettled: refresh })
  const rename = useMutation({ mutationFn: ({ path, to }: { readonly path: string; readonly to: string }) => read(api.board.channels[':path'].rename.$post({ param: { path }, json: { to } })), onSettled: refresh })
  const archive = useMutation({ mutationFn: (path: string) => read(api.board.channels[':path'].archive.$post({ param: { path } })), onSettled: refresh })
  const remove = useMutation({ mutationFn: (path: string) => read(api.board.channels[':path'].$delete({ param: { path } })), onSettled: refresh })
  const error = create.error ?? rename.error ?? archive.error ?? remove.error
  return { create, rename, archive, remove, error }
}

export const pathOf = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '')

export function ChannelNameDialog({ title, description, initial, action, onDone }: { readonly title: string; readonly description: string; readonly initial: string; readonly action: string; readonly onDone: (name: string | null) => void }) {
  const [name, setName] = useState(initial)
  const path = pathOf(name)
  return (
    <Dialog open onOpenChange={(open) => !open && onDone(null)}>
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
    </Dialog>
  )
}

export function ConfirmDialog({ title, description, action, onDone }: { readonly title: string; readonly description: string; readonly action: string; readonly onDone: (isConfirmed: boolean) => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onDone(false)}>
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
    </Dialog>
  )
}
