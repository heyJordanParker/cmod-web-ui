import { artifactColors, type ArtifactTheme } from '@cmodjs/core/artifacts.js'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { Loader2, Maximize2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { framedPage, isDeleted, pageDraft, pageMessageSchema, shortReason, type Artifact } from '../../shared/artifacts.js'
import { useDraft, useDrafts } from '../lib/drafts.js'
import { keepPageHeight, pageHeight, queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Markdown } from './markdown.js'
import { FillProvider, useFill, useSessionFill } from './press.js'

const light = matchMedia('(prefers-color-scheme: light)')

const onAppearance = (listener: () => void) => {
  light.addEventListener('change', listener)
  return () => light.removeEventListener('change', listener)
}

const useAppearance = () => useSyncExternalStore(onAppearance, () => (light.matches ? 'light' : 'dark'))

function themeNow(appearance: ArtifactTheme['appearance']): ArtifactTheme {
  const style = getComputedStyle(document.documentElement)
  return { appearance, colors: Object.fromEntries(artifactColors.map((name) => [name, style.getPropertyValue(`--${name}`).trim()])) }
}

/** Whether an element has come near the screen, so a long thread loads only the pages the person reaches. */
function useIsReached(isAtOnce: boolean) {
  const box = useRef<HTMLDivElement>(null)
  const [isReached, setReached] = useState(isAtOnce)
  useEffect(() => {
    if (isReached || box.current === null) return
    const near: IntersectionObserverInit & { readonly scrollMargin: string } = { rootMargin: '800px', scrollMargin: '800px' }
    const watcher = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setReached(true), near)
    watcher.observe(box.current)
    return () => watcher.disconnect()
  }, [isReached])
  return { box, isReached }
}

/** A page fills the message box only after the person pressed something in it, never by itself. Browsers let a press count for as long. */
const pressLasts = 5_000

/** The frame takes its page's appearance, because a browser puts an opaque color behind a frame of the other one. */
type Page = { readonly key: string; readonly text: string; readonly appearance: ArtifactTheme['appearance'] }

/** How long what a page stored rests before another copy of it, on this screen or another device, draws it. */
const restsFor = 1_000

function Frame({ id, page, title, isShown, height: held, onHeight, onEscape, onUse, onLeave, onStore }: { readonly id: string; readonly page: Page; readonly title: string; readonly isShown: boolean; readonly height: number | undefined; readonly onHeight: (height: number) => void; readonly onEscape: () => void; readonly onUse: () => void; readonly onLeave: () => void; readonly onStore: (stored: string) => void }) {
  // Made as the frame loads, so a page that waited for the person to leave the old one starts with what they typed there.
  const [html] = useState(() => framedPage(page.text, themeNow(page.appearance), useDrafts.getState().drafts[pageDraft(id)]?.text))
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(held)
  const pressedAt = useRef(-Infinity)
  const fill = useFill()
  // Hears the page before it can say anything: an effect after the paint missed the height of a page that loads at once.
  useLayoutEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.source === null || event.source !== frame.current?.contentWindow) return
      const said = pageMessageSchema.safeParse(event.data).data
      if (said?.type === 'artifact.size') {
        setHeight(said.height)
        onHeight(said.height)
      }
      if (said?.type === 'artifact.escape') onEscape()
      if (said?.type === 'artifact.pressed') {
        pressedAt.current = event.timeStamp
        onUse()
      }
      if (said?.type === 'artifact.left') onLeave()
      // What a page stores as it loads is no input, and would replace newer input that has not come from another device yet.
      if (said?.type === 'artifact.stored' && pressedAt.current > -Infinity) onStore(JSON.stringify(said.items))
      if (said?.type === 'artifact.reply' && said.text.trim() !== '' && event.timeStamp - pressedAt.current < pressLasts && fill !== null) {
        onEscape()
        fill(said.text.trim())
      }
    }
    window.addEventListener('message', hear)
    return () => window.removeEventListener('message', hear)
  }, [fill, onHeight, onEscape, onUse, onLeave, onStore])
  return <iframe ref={frame} srcDoc={html} title={title} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" style={{ height, colorScheme: page.appearance }} className={cn('artifact-page', !isShown && 'pointer-events-none absolute inset-x-0 top-0 opacity-0')} />
}

const spinner = (
  <div role="status" aria-label="Loading" className="loading absolute inset-0 flex items-center justify-center">
    <Loader2 className="size-5 animate-spin text-muted-foreground" />
  </div>
)

/** The page of the newest version. An earlier one stays until the next has drawn, so a new version changes it in place, and stays while the person works in it. */
function LivePage({ artifact, isUsed, onEscape, onUse, onLeave }: { readonly artifact: Artifact; readonly isUsed: boolean; readonly onEscape: () => void; readonly onUse: () => void; readonly onLeave: () => void }) {
  const appearance = useAppearance()
  const { text: stored, setText: store } = useDraft(pageDraft(artifact.id))
  const drawnWith = useRef(stored)
  const [copy, setCopy] = useState(0)
  useEffect(() => {
    if (stored === drawnWith.current) return
    const rested = setTimeout(() => {
      drawnWith.current = stored
      setCopy((before) => before + 1)
    }, restsFor)
    return () => clearTimeout(rested)
  }, [stored])
  const page = useMemo((): Page => ({ key: `${artifact.version} ${appearance} ${copy}`, text: artifact.text, appearance }), [artifact.version, artifact.text, appearance, copy])
  const [drawn, setDrawn] = useState<Page>()
  const pages = drawn === undefined || drawn.key === page.key ? [page] : isUsed ? [drawn] : [drawn, page]
  const held = pageHeight(artifact.id)
  return (
    <div className="artifact-body" style={drawn === undefined ? { height: held ?? 160 } : undefined}>
      {pages.map((each) => (
        <Frame
          key={each.key}
          id={artifact.id}
          page={each}
          title={artifact.title}
          isShown={each.key === drawn?.key}
          height={held}
          onEscape={onEscape}
          onUse={onUse}
          onLeave={onLeave}
          onStore={(text) => {
            drawnWith.current = text
            store(text)
          }}
          onHeight={(height) => {
            if (each.key !== page.key) return
            keepPageHeight(artifact.id, height)
            setDrawn(page)
          }}
        />
      ))}
      {drawn === undefined && spinner}
    </div>
  )
}

/** An artifact names itself where another one places it, so none draws itself again inside. */
const IsInside = createContext(false)

/** An artifact at the line of a text that places it. Full screen is the same element over the page, so what the person set in it stays. */
export function ArtifactView({ id, title: given }: { readonly id: string; readonly title: string }) {
  return useContext(IsInside) ? given : <Placed id={id} given={given} />
}

function Placed({ id, given, onClose }: { readonly id: string; readonly given: string; readonly onClose?: (() => void) | undefined }) {
  const isAlone = onClose !== undefined
  const { box, isReached } = useIsReached(isAlone)
  const read = useQuery({ ...queries.artifact(id), enabled: isReached })
  const dialog = useRef<HTMLDialogElement>(null)
  const [isWide, setWide] = useState(false)
  const [isUsed, setUsed] = useState(false)
  const use = useCallback(() => setUsed(true), [])
  // The focus is on its new place only once the event that moves it is over.
  const leave = useCallback(() => void setTimeout(() => setUsed((before) => before && dialog.current?.contains(document.activeElement) === true)), [])
  const artifact = isReached ? read.data : undefined
  const title = read.data?.title ?? given
  const isText = artifact?.type === 'text/markdown'
  const widen = () => {
    const element = dialog.current
    if (element === null) return
    element.removeAttribute('open')
    element.showModal()
    setWide(true)
  }
  useEffect(() => {
    if (isAlone) widen()
  }, [])
  const close = () => dialog.current?.matches(':modal') === true && dialog.current.close()
  const closed = () => {
    setWide(false)
    if (isAlone) return onClose()
    dialog.current?.setAttribute('open', '')
  }
  return (
    <div ref={box} className="artifact" data-artifact={id}>
      <dialog ref={dialog} open tabIndex={-1} onBlur={leave} role={isWide ? 'dialog' : 'group'} aria-label={title} onClose={closed} onClick={(event) => event.target === event.currentTarget && close()} className={cn('artifact-dialog', isText && 'is-text')}>
        {read.isError && (read.data === undefined || isDeleted(read.error.message)) ? (
          <Unread reason={shortReason(read.error.message)} onRetry={isDeleted(read.error.message) ? undefined : () => void read.refetch()} onClose={isWide ? close : undefined} />
        ) : (
          <>
            <div className="artifact-title select-none">
              <span className="min-w-0 flex-1 truncate">{title}</span>
              <button type="button" onClick={isWide ? close : widen} aria-label={isWide ? 'Close' : 'Full screen'} title={isWide ? 'Close (Esc)' : 'Full screen'} className="shrink-0 rounded-md p-1.5 hover:bg-accent hover:text-foreground">
                {isWide ? <X className="size-4" /> : <Maximize2 className="size-3.5" />}
              </button>
            </div>
            <div className="artifact-scroll">{artifact === undefined ? <div className="artifact-body" style={{ height: pageHeight(id) ?? 160 }}>{spinner}</div> : isText ? <Text>{artifact.text}</Text> : <LivePage artifact={artifact} isUsed={isUsed} onEscape={close} onUse={use} onLeave={leave} />}</div>
          </>
        )}
      </dialog>
    </div>
  )
}

const Text = ({ children }: { readonly children: string }): ReactNode => (
  <IsInside value={true}>
    <div className="px-3 py-2.5">
      <Markdown text={children} />
    </div>
  </IsInside>
)

function Unread({ reason, onRetry, onClose }: { readonly reason: string; readonly onRetry: (() => void) | undefined; readonly onClose: (() => void) | undefined }) {
  return (
    <div role="alert" className="artifact-unread">
      <span className="min-w-0 flex-1 truncate">{reason}</span>
      {onRetry !== undefined && (
        <button type="button" onClick={onRetry} className="shrink-0 rounded-md px-2 py-1 font-medium hover:bg-accent hover:text-foreground">
          Retry
        </button>
      )}
      {onClose !== undefined && (
        <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-md p-1.5 hover:bg-accent hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

/** The artifact a link opens full screen, over the page the person was on. Over a session, its buttons write in that session's box. */
export function OpenArtifact() {
  const { artifact } = useSearch({ strict: false })
  const { id: session } = useParams({ strict: false })
  const navigate = useNavigate()
  const fill = useSessionFill(session)
  if (artifact === undefined) return null
  return (
    <FillProvider value={session === undefined ? null : fill}>
      <Placed key={artifact} id={artifact} given="" onClose={() => void navigate({ to: '.', search: (before) => ({ ...before, artifact: undefined }) })} />
    </FillProvider>
  )
}
