import { useEffect, type RefObject } from 'react'
import { create } from 'zustand'
import { walk } from '../../shared/walk.js'

export type Selected = { readonly post: string; readonly text: string; readonly isTouch: boolean; readonly left: number; readonly top: number; readonly bottom: number }

/** The text the person has selected in one post, and where it stands on the screen. */
export const useSelected = create<{ readonly selected: Selected | null }>()(() => ({ selected: null }))

const blocks = 'p, h1, h2, h3, h4, h5, h6, pre, li, blockquote, table, div, ul, ol, details, summary, header'

const marks = { STRONG: ['**', '**'], B: ['**', '**'], EM: ['*', '*'], I: ['*', '*'], U: ['<u>', '</u>'], DEL: ['~~', '~~'], CODE: ['`', '`'] } as const

const spaced = (text: string) => text.replace(/\s+/g, ' ')

const isLoose = (node: Element) => !node.matches('li') && node.parentElement?.closest('li') == null

type Place = { readonly isCode: boolean; readonly depth: number }

function markdownOf(nodes: readonly Node[], nextTable: () => string): string {
  let text = ''
  const gap = (size: 1 | 2) => {
    const said = text.trimEnd()
    const lines = text.slice(said.length).split('\n').length - 1
    text = said === '' ? '' : said + '\n'.repeat(Math.max(lines, size))
  }
  const places: Place[] = [{ isCode: false, depth: 0 }]
  const ends = new Map<Node, () => void>()
  const enter = (node: Node): readonly Node[] => {
    const { isCode, depth } = places.at(-1)!
    const inside = (isCodeIn = isCode, end?: () => void): readonly Node[] => {
      places.push({ isCode: isCodeIn, depth: node instanceof Element && node.matches('li') ? depth + 1 : depth })
      ends.set(node, () => {
        places.pop()
        end?.()
      })
      return [...node.childNodes]
    }
    const say = (words: string): readonly Node[] => {
      text += words
      return []
    }
    if (node.nodeType === Node.TEXT_NODE) {
      const words = node.textContent ?? ''
      return say(isCode ? words : text === '' || text.endsWith('\n') ? spaced(words).trimStart() : spaced(words))
    }
    if (!(node instanceof Element) || node.matches('button, svg, [aria-hidden=true], .select-none')) return []
    // A quote of a tag names its agent and calls nobody.
    const written = node.getAttribute('data-written')
    if (written !== null && !written.startsWith('@[')) return say(written)
    if (node.matches('br')) return say('\\\n')
    if (node.matches('table')) {
      gap(2)
      say(nextTable())
      gap(2)
      return []
    }
    if (node.matches('pre')) {
      gap(2)
      say('```\n')
      return inside(true, () => {
        gap(1)
        say('```')
        gap(2)
      })
    }
    const mark = isCode ? undefined : marks[node.tagName as keyof typeof marks]
    if (mark !== undefined) {
      const words = node.textContent ?? ''
      if (words.trim() === '') return say(spaced(words))
      const [opening, closing] = mark
      say((words.trimStart() === words ? '' : ' ') + opening)
      const from = text.length
      return inside(opening === '`', () => {
        text = text.slice(0, from) + text.slice(from).trim() + closing + (words.trimEnd() === words ? '' : ' ')
      })
    }
    const href = node.matches('a[href^=http]') ? node.getAttribute('href') : null
    if (href !== null && node.textContent !== href) {
      say('[')
      return inside(isCode, () => void say(`](${href})`))
    }
    if (!node.matches(blocks)) return inside()
    const isFirstInItem = node.parentElement?.matches('li') === true && node.previousElementSibling === null
    const size = isLoose(node) && !(node.matches('ul, ol') && depth > 0) ? 2 : 1
    if (!isFirstInItem) gap(size)
    if (/^H[1-6]$/.test(node.tagName)) say(`${'#'.repeat(Number(node.tagName[1]))} `)
    if (node.matches('li')) {
      const list = node.parentElement
      say('   '.repeat(depth) + (list instanceof HTMLOListElement ? `${[...list.children].indexOf(node) + list.start}. ` : '- '))
    }
    return inside(isCode, () => gap(size))
  }
  walk(nodes, enter, (node) => ends.get(node)?.())
  return text.trim()
}

const inlineText = (cell: Element) => markdownOf([...cell.childNodes], () => '')

/** Whether the selection holds any of a cell's text. One that only touches the cell's edge does not. */
function isIn(cell: HTMLElement, range: Range): boolean {
  if (!range.intersectsNode(cell)) return false
  const part = document.createRange()
  part.selectNodeContents(cell)
  if (range.compareBoundaryPoints(Range.START_TO_START, part) > 0) part.setStart(range.startContainer, range.startOffset)
  if (range.compareBoundaryPoints(Range.END_TO_END, part) < 0) part.setEnd(range.endContainer, range.endOffset)
  return part.toString().trim() !== ''
}

/** The rows of a table the selection reaches, whole, under the table's header, because Markdown draws no part of a row. */
function tableText(table: HTMLTableElement, range: Range): string {
  const cells = (row: HTMLTableRowElement) => `| ${[...row.cells].map((cell) => spaced(inlineText(cell)).trim().replace(/\|/g, '\\|')).join(' | ')} |`
  const head = table.tHead?.rows[0] ?? table.rows[0]
  if (head === undefined) return ''
  const picked = [...table.rows].filter((row) => row !== head && [...row.cells].some((cell) => isIn(cell, range)))
  return [cells(head), `| ${[...head.cells].map(() => '---').join(' | ')} |`, ...picked.map(cells)].join('\n')
}

/** The selected text as Markdown, so it is drawn in the reply as it is in the post. */
export function quotedText(range: Range): string {
  const around = range.commonAncestorContainer
  const element = around instanceof Element ? around : around.parentElement
  const table = element?.closest('table')
  if (table != null && element?.closest('td, th') == null) return tableText(table, range)
  const root = element ?? document.body
  const tables = [...root.querySelectorAll('table')].filter((each) => range.intersectsNode(each))
  if (element?.closest('pre') != null) return `\`\`\`\n${range.toString().trimEnd().replace(/^\n+/, '')}\n\`\`\``
  const parts = range.cloneContents()
  const starts = [...root.querySelectorAll('ol')].filter((each) => range.intersectsNode(each)).map((each) => each.start + [...each.children].findIndex((item) => range.intersectsNode(item)))
  parts.querySelectorAll('ol').forEach((each, index) => (each.start = starts[index] ?? 1))
  const list = element?.closest('ul, ol')
  // A range inside a list copies its items without the list, so their numbers would be lost.
  if (list != null && element === list) {
    const items = [...list.children].filter((item) => range.intersectsNode(item))
    const holder = list.cloneNode(false) as HTMLElement
    if (holder instanceof HTMLOListElement) holder.start = (list as HTMLOListElement).start + [...list.children].indexOf(items[0]!)
    holder.append(parts)
    return markdownOf([holder], () => tableText(tables.shift()!, range))
  }
  return markdownOf([...parts.childNodes], () => tableText(tables.shift()!, range))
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
