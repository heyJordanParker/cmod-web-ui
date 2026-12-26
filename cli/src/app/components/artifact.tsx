import { artifactColors, type ArtifactTheme } from '@cmodjs/core/artifacts.js'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { Loader2, Maximize2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { isDeleted, pageDraft, pageMessageSchema, shortReason, themeMessage, type Artifact } from '../../shared/artifacts.js'
import { itemsIn } from '../../shared/options.js'
import { answerInPage, useDraft, useDrafts } from '../lib/drafts.js'
import { sendAnswer } from '../lib/send.js'
import { keepPageHeight, pageHeight, queries } from '../lib/query.js'
import { keptPage, leavePage, newPage, showPage, type Page } from '../lib/pages.js'
import { cn } from '../lib/utils.js'
import { Markdown } from './markdown.js'
import { Options, OptionsState, useAnswered, useAnswers } from './options.js'
import { PlaceProvider, usePlace } from './press.js'
import { ClockTime } from './time.js'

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

/** A page answers only after the person pressed something in it, never by itself. Browsers let a press count for as long. */
const pressLasts = 5_000

/** How long what another copy of a page stored rests before this one draws it, and how long the person has touched nothing in this one. */
const restsFor = 1_000
const isIdleAfter = 5_000

const slotClass = (isShown: boolean) => cn(!isShown && 'pointer-events-none absolute inset-x-0 top-0 opacity-0')

/** One loaded page, drawn or on its way. `LivePage` hands it to a `Frame`, and `lib/pages.ts` keeps it while nothing shows it. */
function Frame({ page, title, isShown, onHeight, onEscape, onUse, onLeave }: { readonly page: Page; readonly title: string; readonly isShown: boolean; readonly onHeight: (height: number) => void; readonly onEscape: () => void; readonly onUse: () => void; readonly onLeave: () => void }) {
  const slot = useRef<HTMLDivElement>(null)
  const appearance = useAppearance()
  const place = usePlace()
  // Hears the page before it can say anything: an effect after the paint missed the height of a page that loads at once.
  useLayoutEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.source === null || event.source !== page.frame.contentWindow) return
      const said = pageMessageSchema.safeParse(event.data).data
      if (said?.type === 'artifact.size') {
        page.frame.style.height = `${said.height}px`
        onHeight(said.height)
      }
      if (said?.type === 'artifact.escape') onEscape()
      if (said?.type === 'artifact.pressed') {
        page.usedAt = event.timeStamp
        onUse()
      }
      if (said?.type === 'artifact.left') onLeave()
      // What a page stores as it loads is no input, and would replace newer input that has not come from another device yet.
      if (said?.type === 'artifact.stored' && page.usedAt !== undefined) {
        const before = page.stored
        page.stored = JSON.stringify(said.items)
        answerInPage(pageDraft(page.artifact), before, page.stored)
      }
      if (said?.type === 'artifact.reply' && said.text.trim() !== '' && page.usedAt !== undefined && event.timeStamp - page.usedAt < pressLasts && place !== null)
        void sendAnswer({ artifact: page.artifact, version: page.version, on: place, text: said.text.trim(), items: itemsIn(page.stored), draft: null }).catch(() => undefined)
    }
    window.addEventListener('message', hear)
    return () => window.removeEventListener('message', hear)
  }, [page, place, onHeight, onEscape, onUse, onLeave])
  useLayoutEffect(() => {
    if (slot.current === null) return
    showPage(page, slot.current)
    return () => leavePage(page)
  }, [page])
  useEffect(() => {
    page.frame.title = title
    page.frame.style.colorScheme = appearance
    const tell = () => page.frame.contentWindow?.postMessage(themeMessage(themeNow(appearance)), '*')
    tell()
    page.frame.addEventListener('load', tell)
    return () => page.frame.removeEventListener('load', tell)
  }, [page, title, appearance])
  return <div ref={slot} className={slotClass(isShown)} />
}

const spinner = (
  <div role="status" aria-label="Loading" className="loading absolute inset-0 flex items-center justify-center">
    <Loader2 className="size-5 animate-spin text-muted-foreground" />
  </div>
)

/** The page of the newest version. An earlier one stays until the next has drawn, so a new version changes it in place, and stays while the person works in it. */
function LivePage({ artifact, isUsed, onEscape, onUse, onLeave }: { readonly artifact: Artifact; readonly isUsed: boolean; readonly onEscape: () => void; readonly onUse: () => void; readonly onLeave: () => void }) {
  const { text: stored } = useDraft(pageDraft(artifact.id))
  const make = () => newPage(artifact, themeNow(light.matches ? 'light' : 'dark'), useDrafts.getState().drafts[pageDraft(artifact.id)]?.text ?? '')
  const [drawn, setDrawn] = useState(() => keptPage(artifact.id))
  const [wanted, setWanted] = useState(() => drawn ?? make())
  const isWaiting = isUsed && drawn !== undefined && drawn.version !== artifact.version
  useEffect(() => {
    if (wanted.version !== artifact.version && !isWaiting) setWanted(make())
  }, [artifact.version, isWaiting])
  // Another copy of the page, on this screen or another device, stored something this one does not show.
  useEffect(() => {
    if (drawn === undefined || drawn !== wanted || stored === drawn.stored) return
    let timer: number
    const wait = (time: number) => {
      timer = window.setTimeout(() => {
        const left = drawn.usedAt === undefined ? 0 : drawn.usedAt + isIdleAfter - performance.now()
        if (left > 0) return wait(left)
        if (useDrafts.getState().drafts[pageDraft(artifact.id)]?.text !== drawn.stored) setWanted(make())
      }, time)
    }
    wait(restsFor)
    return () => window.clearTimeout(timer)
  }, [stored, drawn, wanted])
  const pages = drawn === undefined || drawn === wanted ? [wanted] : [drawn, wanted]
  return (
    <div className="artifact-body" style={drawn === undefined ? { height: pageHeight(artifact.id) ?? 160 } : undefined}>
      {pages.map((each) => (
        <Frame
          key={each.key}
          page={each}
          title={artifact.title}
          isShown={each === drawn}
          onEscape={onEscape}
          onUse={onUse}
          onLeave={onLeave}
          onHeight={(height) => {
            if (each !== wanted) return
            keepPageHeight(artifact.id, height)
            // The one it replaces is not kept.
            if (drawn !== undefined && drawn !== wanted) drawn.usedAt = undefined
            setDrawn(wanted)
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
  const isOptions = artifact?.type === 'application/json'
  const place = usePlace()
  const answered = useAnswered(id, artifact?.version ?? 0, isOptions)
  const pageAnswer = useAnswers(id, artifact?.type === 'text/html').at(-1)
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
              {isOptions && <OptionsState answered={answered} />}
              {artifact?.type === 'text/html' && pageAnswer !== undefined && <span className="shrink-0">Sent <ClockTime at={pageAnswer.createdAt} /></span>}
              <button type="button" onClick={isWide ? close : widen} aria-label={isWide ? 'Close' : 'Full screen'} title={isWide ? 'Close (Esc)' : 'Full screen'} className="shrink-0 rounded-md p-1.5 hover:bg-accent hover:text-foreground">
                {isWide ? <X className="size-4" /> : <Maximize2 className="size-3.5" />}
              </button>
            </div>
            <div className="artifact-scroll">{artifact === undefined ? <div className="artifact-body" style={{ height: pageHeight(id) ?? 160 }}>{spinner}</div> : isText ? <Text>{artifact.text}</Text> : isOptions ? <Options artifact={artifact} answered={answered} on={place} /> : <LivePage artifact={artifact} isUsed={isUsed} onEscape={close} onUse={use} onLeave={leave} />}</div>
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

/** The artifact a link opens full screen, over the page the person was on. Over a session, an answer goes to that session. */
export function OpenArtifact() {
  const { artifact } = useSearch({ strict: false })
  const { id: session } = useParams({ strict: false })
  const navigate = useNavigate()
  const place = useMemo(() => (session === undefined ? null : { session }), [session])
  if (artifact === undefined) return null
  return (
    <PlaceProvider value={place}>
      <Placed key={artifact} id={artifact} given="" onClose={() => void navigate({ to: '.', search: (before) => ({ ...before, artifact: undefined }) })} />
    </PlaceProvider>
  )
}
