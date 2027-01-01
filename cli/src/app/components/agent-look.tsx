import { useMutation } from '@tanstack/react-query'
import { Bot, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { AgentLook, Look } from '../../shared/looks.js'
import { colorNamed, colors, iconNames, lookIcon, pickLook, useLook, useNamedLook } from '../lib/looks.js'
import { cn } from '../lib/utils.js'
import { Button } from './ui/button.js'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Toggle, ToggleGroup } from './ui/toggle-group.js'

const sizes = { large: 'size-8 rounded-lg [&>svg]:size-[18px]', small: 'size-6 rounded-full [&>svg]:size-3.5', tiny: 'size-4 rounded-full [&>svg]:size-2.5', row: 'size-5 rounded-md [&>svg]:size-3', chip: 'size-3.5 rounded-[4px] [&>svg]:size-2.5', preview: 'size-14 rounded-xl [&>svg]:size-7', card: 'size-[72px] rounded-xl [&>svg]:size-9' } as const

/** An agent's picture, or its icon on its color. An agent with a color alone shows the robot on it, and one whose look is on its way shows its place. */
export function LookTile({ look, size, className }: { readonly look: Look | undefined; readonly size: keyof typeof sizes; readonly className?: string }) {
  if (look === undefined) return <span className={cn('shrink-0 bg-foreground/8', sizes[size], className)} />
  if (look.picture !== null) return <img src={look.picture} alt="" className={cn('shrink-0 bg-foreground/8 object-cover', sizes[size], className)} />
  const Icon = lookIcon(look.icon) ?? Bot
  const color = colorNamed(look.color)
  return (
    <span className={cn('flex shrink-0 items-center justify-center text-white', sizes[size], className)} style={{ backgroundColor: color === undefined ? '#52525b' : colors[color] }}>
      <Icon strokeWidth={2.25} />
    </span>
  )
}

/** A writer on the Board: an agent by the id of its session, its Board author, or the Board's agent, or a person by the account that writes. */
export type Actor = { readonly kind: 'agent'; readonly id: string } | { readonly kind: 'person'; readonly account: string; readonly name: string }

/** A person's look until the Board keeps one: the person icon on grey. */
const personLook: Look = { color: null, icon: 'user', picture: null }

/** The tile of any writer, an agent's look or a person's. */
export function ActorTile({ actor, size, className }: { readonly actor: Actor; readonly size: keyof typeof sizes; readonly className?: string }) {
  if (actor.kind === 'agent') return <AgentTile id={actor.id} size={size} {...(className === undefined ? {} : { className })} />
  return <LookTile look={personLook} size={size} {...(className === undefined ? {} : { className })} />
}

/** The tile of the agent a session or an author runs as. */
export function AgentTile({ id, size, className }: { readonly id: string; readonly size: keyof typeof sizes; readonly className?: string }) {
  return <LookTile look={useLook(id)} size={size} {...(className === undefined ? {} : { className })} />
}

export function NamedTile({ name, project, size = 'row', className }: { readonly name: string; readonly project?: string | null; readonly size?: keyof typeof sizes; readonly className?: string }) {
  return <LookTile look={useNamedLook(name, project)} size={size} {...(className === undefined ? {} : { className })} />
}

/** A square of 256 pixels cut from the middle, so a picture of any size weighs a few kilobytes. Safari writes no WebP, and gives a PNG instead. */
async function squareOf(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 })
  canvas.getContext('2d')?.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256)
  return canvas.toDataURL('image/webp', 0.85)
}

export function LookDialog({ agent, isOpen, onClose }: { readonly agent: AgentLook; readonly isOpen: boolean; readonly onClose: () => void }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPopup className="w-full sm:w-[28rem]">
        <LookPicker key={String(isOpen)} agent={agent} onClose={onClose} />
      </DialogPopup>
    </Dialog>
  )
}

function LookPicker({ agent, onClose }: { readonly agent: AgentLook; readonly onClose: () => void }) {
  const [draft, setDraft] = useState<Look>({ color: agent.color, icon: agent.icon, picture: agent.picture })
  const [mode, setMode] = useState<'icon' | 'picture'>(agent.picture === null ? 'icon' : 'picture')
  const file = useRef<HTMLInputElement>(null)
  const add = useMutation({ mutationFn: squareOf, onSuccess: (picture) => setDraft((now) => ({ ...now, picture })) })
  const shown = mode === 'icon' ? { ...draft, picture: null } : draft
  const save = () => {
    pickLook(agent, shown)
    onClose()
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>Choose agent icon</DialogTitle>
        <DialogDescription>Choose an icon and a color, or a picture.</DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <LookTile look={shown} size="large" />
            <span className="truncate font-bold">{agent.name}</span>
          </div>
          <ToggleGroup aria-label="Icon type" variant="segmented" className="w-full *:flex-1" value={[mode]} onValueChange={(next) => (next[0] === 'icon' || next[0] === 'picture') && setMode(next[0])}>
            <Toggle value="icon">Icon</Toggle>
            <Toggle value="picture">Picture</Toggle>
          </ToggleGroup>
          {mode === 'icon' ? (
            <>
              <div>
                <div className="mb-1.5 text-xs font-medium text-muted-foreground">Color</div>
                <div role="group" aria-label="Color" className="flex flex-wrap gap-1">
                  {Object.entries(colors).map(([name, color]) => (
                    <button key={name} type="button" aria-label={name} aria-pressed={colorNamed(draft.color) === name} onClick={() => setDraft((now) => ({ ...now, color: name }))} className="flex size-9 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className={cn('size-5 rounded-full', colorNamed(draft.color) === name && 'ring-2 ring-foreground/80 ring-offset-2 ring-offset-popover')} style={{ backgroundColor: color }} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-medium text-muted-foreground">Icon</div>
                <div className="grid grid-cols-8 gap-0.5">
                  {iconNames.map((name) => {
                    const Icon = lookIcon(name)
                    return (
                      Icon !== undefined && (
                        <button key={name} type="button" aria-label={name} title={name} aria-pressed={draft.icon === name} onClick={() => setDraft((now) => ({ ...now, icon: name }))} className={cn('flex aspect-square items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring', draft.icon === name && 'bg-accent text-foreground ring-1 ring-border ring-inset')}>
                          <Icon className="size-4.5" />
                        </button>
                      )
                    )
                  })}
                </div>
              </div>
            </>
          ) : (
            <div data-takes-files onDragOver={(event) => event.preventDefault()} onDrop={(event) => (event.preventDefault(), event.dataTransfer.files[0] !== undefined && add.mutate(event.dataTransfer.files[0]))} className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-8">
              {draft.picture !== null && <LookTile look={draft} size="preview" />}
              <input ref={file} type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] !== undefined && add.mutate(event.target.files[0])} />
              <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()}>
                <Upload /> Upload picture
              </Button>
              {add.isError && <span className="text-[13px] text-destructive">This file is no picture the browser can read.</span>}
            </div>
          )}
        </div>
      </DialogPanel>
      <DialogFooter className="border-border">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={save} disabled={mode === 'picture' ? draft.picture === null : draft.color === null || draft.icon === null}>
          Save
        </Button>
      </DialogFooter>
    </>
  )
}
