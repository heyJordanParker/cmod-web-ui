import { useState, useLayoutEffect, useRef } from 'react'
import { type BoardMessage } from '../../../shared/board.js'
import { LinkOrigin } from '../../components/file-preview.js'
import { Markdown } from '../../components/markdown.js'
import { cn } from '../../lib/utils.js'

const foldedMost = 2000

function foldedOf(text: string): string {
  if (text.length <= foldedMost) return text
  const paragraph = text.lastIndexOf('\n\n', foldedMost)
  const word = text.lastIndexOf(' ', foldedMost)
  return text.slice(0, paragraph > foldedMost / 2 ? paragraph : word > foldedMost / 2 ? word : foldedMost)
}

/** Where a folded post ends: after twelve lines, or under the page that stands there, which is never cut. */
function foldOf(element: HTMLElement): { readonly height: number; readonly isAtPage: boolean } {
  const { top } = element.getBoundingClientRect()
  const lines = 12 * Number.parseFloat(getComputedStyle(element).lineHeight)
  const page = [...element.querySelectorAll('.artifact')].map((each) => each.getBoundingClientRect()).find((each) => each.top - top < lines && each.bottom - top > lines)
  return page === undefined ? { height: lines, isAtPage: false } : { height: Math.ceil(page.bottom - top), isAtPage: true }
}

export function Folded({ text, from, isSelected }: { readonly text: string; readonly from: BoardMessage; readonly isSelected: boolean }) {
  const [isWhole, setWhole] = useState(false)
  const folded = foldedOf(text)
  const isCut = folded.length < text.length
  const [overflows, setOverflows] = useState(false)
  const [fold, setFold] = useState<ReturnType<typeof foldOf>>()
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = box.current
    if (element === null) return
    const measure = () => {
      const next = foldOf(element)
      setFold((before) => (before?.height === next.height && before.isAtPage === next.isAtPage ? before : next))
      setOverflows(element.scrollHeight > next.height + 2)
    }
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    for (const child of element.children) watcher.observe(child)
    return () => watcher.disconnect()
  }, [])
  return (
    <>
      <div ref={box} style={isWhole || fold?.isAtPage !== true ? undefined : { maxHeight: fold.height }} className={cn('relative text-[15px] leading-[1.46668] text-foreground', !isWhole && 'max-h-[12lh] overflow-hidden')}>
        <LinkOrigin value={{ session: from.author.handle }}>
          <Markdown text={isWhole ? text : folded} from={from} />
        </LinkOrigin>
        {!isWhole && (overflows || isCut) && fold?.isAtPage !== true && <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t to-transparent', isSelected ? 'from-[color-mix(in_oklab,var(--color-background),var(--color-primary)_8%)]' : 'from-background group-hover:from-[color-mix(in_oklab,var(--color-background),var(--color-foreground)_4%)]')} />}
      </div>
      {(overflows || isCut || isWhole) && (
        <button type="button" onClick={() => setWhole(!isWhole)} className="w-fit text-[13px] text-primary hover:underline">
          {isWhole ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}
