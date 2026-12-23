import { useEffect, type RefObject } from 'react'
import { create } from 'zustand'

export type Selected = { readonly post: string; readonly text: string; readonly isTouch: boolean; readonly left: number; readonly top: number; readonly bottom: number }

/** The text the person has selected in one post, and where it stands on the screen. */
export const useSelected = create<{ readonly selected: Selected | null }>()(() => ({ selected: null }))

const blocks = 'p, h1, h2, h3, h4, h5, h6, pre, li, blockquote, tr, div, ul, ol, table, details, summary, header'

/** The selected text as Markdown lines: a blank line between blocks, and each list item and code block kept as one. */
export function quotedText(range: Range): string {
  let text = ''
  const gap = (size: 1 | 2) => {
    text = text.replace(/[ \t]+$/, '')
    if (text !== '') while (!text.endsWith('\n'.repeat(size))) text += '\n'
  }
  const visit = (node: Node, isCode: boolean): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const words = node.textContent ?? ''
      text += isCode ? words : text === '' || text.endsWith('\n') ? words.replace(/\s+/g, ' ').trimStart() : words.replace(/\s+/g, ' ')
      return
    }
    if (!(node instanceof Element) && !(node instanceof DocumentFragment)) return
    if (node instanceof Element) {
      if (node.matches('button, svg, [aria-hidden=true], .select-none')) return
      const written = node.getAttribute('data-written')
      if (written !== null) return void (text += written)
      if (node.matches('br')) return void (text += '\n')
      if (node.matches('td, th') && node.previousElementSibling !== null) text += ' | '
      if (node.matches(blocks)) gap(node.matches('li, tr') ? 1 : 2)
      if (node.matches('li')) text += node.parentElement?.matches('ol') === true ? `${[...node.parentElement.children].indexOf(node) + (node.parentElement as HTMLOListElement).start}. ` : '- '
      if (node.matches('pre')) {
        text += '```\n'
        for (const child of node.childNodes) visit(child, true)
        gap(1)
        text += '```'
        return gap(2)
      }
    }
    for (const child of node.childNodes) visit(child, isCode)
    if (node instanceof Element && node.matches(blocks)) gap(node.matches('li, tr') ? 1 : 2)
  }
  const around = range.commonAncestorContainer
  const element = around instanceof Element ? around : around.parentElement
  visit(range.cloneContents(), element?.closest('pre, code') != null)
  return text.trim()
}

/** The selected range, cut to the one post it starts in, or nothing when it reaches words of another. */
function rangeInPost(within: HTMLElement): { readonly range: Range; readonly post: string } | undefined {
  const selection = window.getSelection()
  if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return undefined
  const range = selection.getRangeAt(0).cloneRange()
  const start = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement
  const body = start?.closest<HTMLElement>('[data-quotable]')
  if (body == null || !within.contains(body)) return undefined
  if (!body.contains(range.endContainer)) {
    const rest = document.createRange()
    rest.selectNodeContents(body)
    rest.setStart(rest.endContainer, rest.endOffset)
    rest.setEnd(range.endContainer, range.endOffset)
    if (range.endOffset !== 0 && rest.toString().trim() !== '') return undefined
    range.setEnd(body, body.childNodes.length)
  }
  return { range, post: body.dataset['quotable'] ?? '' }
}

/** Follows what the person selects in the posts of a thread. */
export function useSelecting(scroller: RefObject<HTMLElement | null>, isReady: boolean): void {
  useEffect(() => {
    const within = scroller.current
    if (within === null || !isReady) return
    let isPressed = false
    let isTouch = false
    let timer: number | undefined
    const clear = () => useSelected.getState().selected !== null && useSelected.setState({ selected: null })
    const look = () => {
      window.clearTimeout(timer)
      const found = isPressed ? undefined : rangeInPost(within)
      const lines = found === undefined ? [] : [...found.range.getClientRects()].filter((each) => each.width > 0 && each.height > 0)
      const text = found === undefined || lines.length === 0 ? '' : quotedText(found.range)
      const frame = within.getBoundingClientRect()
      const top = Math.min(...lines.map((each) => each.top))
      const bottom = Math.max(...lines.map((each) => each.bottom))
      if (found === undefined || text === '' || bottom < frame.top || top > frame.bottom) return clear()
      const first = lines.filter((each) => (isTouch ? each.bottom > bottom - 4 : each.top < top + 4))
      const left = (Math.min(...first.map((each) => each.left)) + Math.max(...first.map((each) => each.right))) / 2
      useSelected.setState({ selected: { post: found.post, text, isTouch, left, top: Math.max(top, frame.top), bottom: Math.min(bottom, frame.bottom) } })
    }
    const soon = () => {
      window.clearTimeout(timer)
      if (window.getSelection()?.isCollapsed !== false) return clear()
      timer = window.setTimeout(look, isTouch ? 180 : 0)
    }
    const down = (event: PointerEvent) => {
      isTouch = event.pointerType === 'touch'
      isPressed = !isTouch && !(event.target instanceof Element && event.target.closest('[data-quote-bar]') !== null)
    }
    const up = () => {
      isPressed = false
      soon()
    }
    document.addEventListener('selectionchange', soon)
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('resize', soon)
    within.addEventListener('scroll', look, { passive: true })
    return () => {
      window.clearTimeout(timer)
      clear()
      document.removeEventListener('selectionchange', soon)
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('resize', soon)
      within.removeEventListener('scroll', look)
    }
  }, [isReady])
}
