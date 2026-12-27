import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { cn } from '../lib/utils.js'

/**
 * A frame whose page the app can't give its drop script, a PDF in Chromium's viewer or an attached HTML file. Such a page opens a file dropped on it in a new tab, before the app hears of it. So a clear cover lies over it while the pointer is off it, and takes the drag. The pointer moving onto it with no button held lifts the cover, while a drag holds one, so its clicks and scrolls reach the page, and the cover comes back once the pointer leaves the window, moves over the app, or the browser loses the focus.
 */
export function CoveredFrame({ className, ...frame }: ComponentProps<'iframe'> & { readonly title: string }) {
  const around = useRef<HTMLDivElement>(null)
  const [isLifted, setLifted] = useState(false)
  // Listened to while the cover lies there too: a pointer that leaves right after it came on would otherwise leave before the cover's listeners are there.
  useEffect(() => {
    const cover = () => setLifted(false)
    const onMove = (event: PointerEvent) => event.target instanceof Node && around.current?.contains(event.target) !== true && cover()
    // A click into the page moves the focus into its frame, which the document still holds.
    const onBlur = () => setTimeout(() => !document.hasFocus() && cover())
    document.documentElement.addEventListener('mouseleave', cover)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('blur', onBlur)
    return () => {
      document.documentElement.removeEventListener('mouseleave', cover)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('blur', onBlur)
    }
  }, [])
  return (
    <div ref={around} className={cn('relative', className)}>
      <iframe {...frame} className="size-full rounded-[inherit] bg-transparent [color-scheme:dark]" />
      {!isLifted && <div aria-hidden className="absolute inset-0" onPointerMove={(event) => event.buttons === 0 && setLifted(true)} />}
    </div>
  )
}
