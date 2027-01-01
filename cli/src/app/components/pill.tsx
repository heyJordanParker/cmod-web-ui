import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react'
import { useContext, useState, type ReactElement } from 'react'
import { placeOf } from '../../shared/attachments.js'
import { PostFiles, sizeOf, useFile, type AttachedFile } from '../lib/files.js'
import { cn } from '../lib/utils.js'
import { PictureViewer } from './pictures.js'
import { Lightbox } from './rich.js'
import { ZoomablePicture } from './zoomable-picture.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'
import { CoveredFrame } from './covered-frame.js'

const isPicture = (file: AttachedFile) => file.type.startsWith('image/')
const isPage = (file: AttachedFile) => file.type === 'text/html' || file.type === 'application/pdf'

/** The start and the end of a long name, because the end tells two screenshots apart. */
const shortOf = (name: string): string => {
  const said = name.replace(/\.(png|jpe?g|gif|webp|heic)$/i, '')
  return said.length <= 26 ? said : `${said.slice(0, 13).trimEnd()}…${said.slice(-11).trimStart()}`
}

/** Opens a file whole, as its picture below the post does. */
export function FileOpener({ file, children }: { readonly file: AttachedFile; readonly children: (open: () => void) => ReactElement }) {
  const [isOpen, setOpen] = useState(false)
  const pictures = useContext(PostFiles).filter(({ type }) => type.startsWith('image/'))
  const place = pictures.findIndex(({ id }) => id === file.id)
  const [at, setAt] = useState(0)
  if (place !== -1)
    return (
      <>
        {children(() => {
          setAt(place)
          setOpen(true)
        })}
        <PictureViewer pictures={pictures} open={isOpen} at={at} onMove={setAt} onOpenChange={setOpen} />
      </>
    )
  return (
    <>
      {children(() => (isPicture(file) || isPage(file) ? setOpen(true) : window.open(file.href, '_blank', 'noreferrer')))}
      <Lightbox open={isOpen} onOpenChange={setOpen} title={file.name} href={file.href}>
        {isPicture(file) ? <ZoomablePicture src={file.href} name={file.name} /> : <CoveredFrame src={file.href} title={file.name} sandbox={file.type === 'application/pdf' ? undefined : 'allow-scripts'} className="size-full rounded-lg" />}
      </Lightbox>
    </>
  )
}

/** An attachment where it stands in a text. */
export function Pill({ id, name, isSelected = false }: { readonly id: string; readonly name: string; readonly isSelected?: boolean }) {
  const file = useFile(id, name)
  const [size, setSize] = useState<string>()
  return (
    <FileOpener file={file}>
      {(open) => (
        <Tooltip>
          <TooltipTrigger
            render={
              // A span, because Tiptap hands no press on a button to ProseMirror, and so a pill could not be dragged by its edge.
              <span role="button" tabIndex={-1} onClick={open} aria-label={`Open ${file.name}`} data-missing={file.error === undefined ? undefined : ''} className={cn('attachment-pill', isSelected && 'is-selected')}>
                {isPicture(file) && <img src={file.href} alt="" draggable={false} />}
                <span>{shortOf(file.name)}</span>
              </span>
            }
          />
          <TooltipPopup side="top" className="max-w-80 text-[13px]">
            <span className="flex flex-col gap-1.5 py-1">
              {isPicture(file) && <img src={file.href} alt="" onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => setSize(`${naturalWidth} × ${naturalHeight}`)} className="max-h-56 max-w-full self-start rounded-md object-contain" />}
              <span className="font-medium wrap-anywhere">{file.name}</span>
              <span className={cn('text-xs', file.error === undefined ? 'text-muted-foreground' : 'text-destructive')}>{file.error ?? [file.size > 0 && sizeOf(file.size), size].filter(Boolean).join(' · ')}</span>
            </span>
          </TooltipPopup>
        </Tooltip>
      )}
    </FileOpener>
  )
}

function PillView({ node, selected }: ReactNodeViewProps) {
  return (
    <NodeViewWrapper as="span" data-drag-handle="">
      <Pill id={String(node.attrs['id'])} name={String(node.attrs['name'])} isSelected={selected} />
    </NodeViewWrapper>
  )
}

export const writtenPlace = (attrs: Readonly<Record<string, unknown>>): string => placeOf({ id: String(attrs['id']), name: String(attrs['name']) })

/** An attachment in a message box: one object, which one Backspace takes out whole. */
export const AttachmentNode = Node.create({
  name: 'attachment',
  group: 'inline',
  inline: true,
  atom: true,
  draggable: true,
  addAttributes: () => ({ id: { default: '' }, name: { default: '' } }),
  parseHTML: () => [],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes)],
  renderText: ({ node }) => writtenPlace(node.attrs),
  addNodeView: () => ReactNodeViewRenderer(PillView, { as: 'span' }),
})
