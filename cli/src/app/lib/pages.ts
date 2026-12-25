import type { ArtifactTheme } from '@cmodjs/core/artifacts.js'
import { framedPage, type Artifact } from '../../shared/artifacts.js'
import { pageHeight } from './query.js'

/** One loaded page of an artifact, with its frame. */
export type Page = {
  readonly key: number
  readonly artifact: string
  readonly version: number
  readonly frame: HTMLIFrameElement
  /** All the page holds in its `localStorage`, as JSON. */
  stored: string
  /** When the person last pressed or typed in it. */
  usedAt: number | undefined
}

let made = 0

export function newPage(artifact: Artifact, theme: ArtifactTheme, stored: string): Page {
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads')
  frame.className = 'artifact-page'
  frame.style.height = `${pageHeight(artifact.id) ?? 150}px`
  frame.srcdoc = framedPage(artifact.text, theme, stored)
  return { key: (made += 1), artifact: artifact.id, version: artifact.version, frame, stored, usedAt: undefined }
}

/** The pages the person used and left, still loaded, as a browser keeps a tab. */
const kept = new Map<string, Page>()

const shelf = document.createElement('div')
shelf.hidden = true
document.body.append(shelf)

// Safari has no `moveBefore` yet, and a frame moved any other way loads again. There a page comes back with what it stored.
const canMove = 'moveBefore' in Element.prototype

const move = (page: Page, to: Element) => (to as Element & { moveBefore: (node: Element, before: Element | null) => void }).moveBefore(page.frame, null)

export const keptPage = (artifact: string): Page | undefined => kept.get(artifact)

export function showPage(page: Page, slot: Element): void {
  if (kept.get(page.artifact) === page) kept.delete(page.artifact)
  if (page.frame.isConnected) move(page, slot)
  else slot.append(page.frame)
}

export function leavePage(page: Page): void {
  if (page.usedAt === undefined || !canMove) return page.frame.remove()
  kept.get(page.artifact)?.frame.remove()
  kept.set(page.artifact, page)
  move(page, shelf)
}
