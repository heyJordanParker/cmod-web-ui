/** What a copy leaves out, as the browser's own copy does. */
const unread = 'button, svg, [aria-hidden=true], .select-none'

/** Whether the selection holds a chip whole. Part of one is its words. */
function holds(range: Range, chip: Element): boolean {
  const inside = document.createRange()
  inside.selectNodeContents(chip)
  if (range.compareBoundaryPoints(Range.START_TO_START, inside) > 0) inside.setStart(range.startContainer, range.startOffset)
  if (range.compareBoundaryPoints(Range.END_TO_END, inside) < 0) inside.setEnd(range.endContainer, range.endOffset)
  return inside.toString().trim() === chip.textContent?.trim()
}

/** The selected words with each reference as a message writes it, so it is still one where it is pasted. */
function copied(range: Range): { readonly text: string; readonly html: string } | undefined {
  const around = range.commonAncestorContainer
  const element = around instanceof Element ? around : around.parentElement
  const only = element?.closest('[data-written]')
  const written = only?.getAttribute('data-written')
  if (written != null) return holds(range, only!) ? { text: written, html: written } : undefined
  const chips = [...(element?.querySelectorAll('[data-written]') ?? [])].filter((chip) => range.intersectsNode(chip))
  if (element == null || chips.length === 0) return undefined
  const copy = document.createElement('div')
  copy.style.cssText = `position:fixed;left:-9999px;top:0;width:${element.clientWidth}px;white-space:${getComputedStyle(element).whiteSpace}`
  copy.append(range.cloneContents())
  copy.querySelectorAll('[data-written]').forEach((chip, index) => {
    const original = chips[index]
    if (original !== undefined && holds(range, original)) chip.replaceWith(chip.getAttribute('data-written') ?? '')
  })
  copy.querySelectorAll(unread).forEach((each) => each.remove())
  document.body.append(copy)
  const text = copy.innerText.trim()
  copy.remove()
  return { text, html: copy.innerHTML }
}

/** Copies a reference as one. A message box and a text field copy their own text. */
export function followCopies(): void {
  document.addEventListener('copy', (event) => {
    const selection = window.getSelection()
    if (event.defaultPrevented || selection === null || selection.isCollapsed || selection.rangeCount === 0) return
    if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable=true]') !== null) return
    const copy = copied(selection.getRangeAt(0))
    if (copy === undefined) return
    event.clipboardData?.setData('text/plain', copy.text)
    event.clipboardData?.setData('text/html', copy.html)
    event.preventDefault()
  })
}
