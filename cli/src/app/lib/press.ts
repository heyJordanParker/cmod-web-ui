import type { PointerEvent } from 'react'

const clickAfterTouch = 800

const isField = (target: EventTarget) => (target as Element).tagName === 'INPUT'

function skipNextClick() {
  const page = document
  const skip = (event: Event) => {
    if (!event.isTrusted) return
    event.preventDefault()
    event.stopPropagation()
    stop()
  }
  const stop = () => {
    clearTimeout(timer)
    page.removeEventListener('click', skip, true)
  }
  const timer = setTimeout(stop, clickAfterTouch)
  page.addEventListener('click', skip, true)
}

export function pressOverBox() {
  return {
    onPointerDown: (event: PointerEvent) => {
      if (!isField(event.target)) event.preventDefault()
    },
    onPointerUp: (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || isField(event.target)) return
      let under = document.elementFromPoint(event.clientX, event.clientY)
      while (under !== null && !('click' in under)) under = under.parentElement
      if (under === null || !event.currentTarget.contains(under)) return
      skipNextClick()
      ;(under as HTMLElement).click()
    },
  }
}
