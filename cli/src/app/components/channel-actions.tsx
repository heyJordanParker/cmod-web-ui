import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { Channel, Rule } from '../../shared/board.js'
import { agentIn } from '../../shared/direct.js'
import { eachRow } from '../../shared/early.js'
import { api, read } from '../lib/api.js'
import { readAgain } from '../lib/lists.js'
import { change, type Draw } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { AskedDialog } from './asked.js'
import { Button } from './ui/button.js'
import { DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

const refresh = () => Promise.all([readAgain(['board']), queryClient.invalidateQueries({ queryKey: ['sidebar'] })])

const inChannels = (path: string, to: (channel: Channel) => Channel | undefined): Draw[] => [{ key: queries.channels().queryKey, isExact: true, draw: (channels: readonly Channel[]) => eachRow(channels, (each) => (each.channel === path ? to(each) : each)) }]

const gone = () => undefined

/** Hono's client puts a parameter in the address as it is, and a direct message's path holds a slash. */
const inPath = (path: string) => ({ path: encodeURIComponent(path) })

export function useChannelActions() {
  const create = useMutation({ mutationFn: ({ path, rules }: { readonly path: string; readonly rules?: readonly Rule[] }) => read(api.board.channels.$post({ json: { path, ...(rules === undefined ? {} : { rules: [...rules] }) } })), onSettled: refresh })
  const rename = useMutation({ mutationFn: ({ path, to }: { readonly path: string; readonly to: string }) => change({ lane: `channel ${path}`, draws: inChannels(path, (each) => ({ ...each, channel: to })), refused: `#${path} not renamed`, send: () => read(api.board.channels[':path'].rename.$post({ param: inPath(path), json: { to } })) }) })
  const archive = useMutation({ mutationFn: (path: string) => change({ lane: `channel ${path}`, draws: inChannels(path, gone), refused: agentIn(path) === undefined ? `#${path} not archived` : 'Conversation not closed', send: () => read(api.board.channels[':path'].archive.$post({ param: inPath(path) })) }) })
  const remove = useMutation({ mutationFn: (path: string) => change({ lane: `channel ${path}`, draws: inChannels(path, gone), refused: `#${path} not deleted`, send: () => read(api.board.channels[':path'].$delete({ param: inPath(path) })) }) })
  const { error } = create
  return { create, rename, archive, remove, error }
}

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
