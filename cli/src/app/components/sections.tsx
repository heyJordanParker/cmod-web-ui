import { useEffect, useState } from 'react'
import { AskedDialog } from './asked.js'
import { Button } from './ui/button.js'
import { DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

export function useFolded(key: string): readonly [ReadonlySet<string>, (id: string) => void] {
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]))
  useEffect(() => localStorage.setItem(key, JSON.stringify([...folded])), [key, folded])
  return [folded, (id) => setFolded((before) => (before.has(id) ? new Set([...before].filter((each) => each !== id)) : new Set([...before, id])))]
}

export function SectionName({ title, initial, onDone }: { readonly title: string; readonly initial: string; readonly onDone: (name: string | null) => void }) {
  const [name, setName] = useState(initial)
  return (
    <AskedDialog onOpenChange={(open) => !open && onDone(null)}>
      <DialogPopup className="max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() !== '') onDone(name.trim())
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Section name" />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onDone(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={name.trim() === ''}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </AskedDialog>
  )
}
