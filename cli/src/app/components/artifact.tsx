import { Maximize2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Markdown } from './markdown.js'
import { Lightbox } from './rich.js'
import { Button } from './ui/button.js'
import { Spinner } from './ui/spinner.js'

/** A trial for th_xzfvrvsce4zv: an artifact in a post, whole, at the line that places it. */
export function Artifact({ href, name }: { readonly href: string; readonly name: string }) {
  const [isLarge, setLarge] = useState(false)
  const [height, setHeight] = useState<number>()
  const [text, setText] = useState<string>()
  const frame = useRef<HTMLIFrameElement>(null)
  const title = name.replace(/\.(html|md|off|slow)$/g, '')
  const isText = name.endsWith('.md')
  useEffect(() => {
    if (isText) void fetch(href).then(async (answer) => setText(await answer.text()))
    const onMessage = (event: MessageEvent) => event.source === frame.current?.contentWindow && typeof event.data?.height === 'number' && setHeight(event.data.height)
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [href])
  if (name.endsWith('.off'))
    return (
      <div className="my-2 flex h-11 items-center justify-between gap-3 rounded-lg border border-border pr-2 pl-3 text-[13px] text-muted-foreground">
        <span className="truncate">Mac Studio is off</span>
        <Button size="sm" variant="ghost-muted">Retry</Button>
      </div>
    )
  if (name.endsWith('.slow'))
    return (
      <div className="my-2 flex h-60 items-center justify-center rounded-lg border border-border">
        <Spinner size="lg" tone="muted" />
      </div>
    )
  const head = (
    <div className="flex h-8 items-center gap-2 text-xs text-muted-foreground">
      <span className="min-w-0 flex-1 truncate">{title}</span>
      <button type="button" onClick={() => setLarge(true)} className="flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-foreground" aria-label="Full screen">
        <Maximize2 className="size-3.5" />
      </button>
    </div>
  )
  const page = (className: string, ref?: typeof frame): ReactNode => <iframe ref={ref} src={href} title={title} sandbox="allow-scripts" className={className} style={ref && { height: height ?? 240 }} />
  return (
    <div className="my-2">
      {isText ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="border-b border-border pr-1 pl-3">{head}</div>
          <div className="px-3 py-2">{text !== undefined && <Markdown text={text} />}</div>
        </div>
      ) : (
        <>
          {head}
          <div className="overflow-hidden rounded-lg">{page('block w-full', frame)}</div>
        </>
      )}
      <Lightbox open={isLarge} onOpenChange={setLarge} title={title}>
        {isText ? text !== undefined && <Markdown text={text} /> : page('size-full rounded-lg')}
      </Lightbox>
    </div>
  )
}
