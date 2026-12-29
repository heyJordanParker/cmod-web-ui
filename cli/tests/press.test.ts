import { afterEach, expect, test } from 'bun:test'
import { pressOverBox } from '../src/app/lib/press.js'

class Element {
  clicks = 0
  tagName = 'DIV'
  constructor(readonly parentElement: Element | null = null) {}
  contains(other: Element | null): boolean {
    return other !== null && (other === this || this.contains(other.parentElement))
  }
  click() {
    this.clicks++
  }
}
class Drawing {
  constructor(readonly parentElement: Element) {}
}
class Field extends Element {
  override tagName = 'INPUT'
}

const document = (globalThis as { document?: unknown }).document
afterEach(() => {
  ;(globalThis as { document?: unknown }).document = document
})

let clickListeners: ((event: unknown) => void)[] = []
const under = (element: Element | null) => {
  clickListeners = []
  ;(globalThis as { document?: unknown }).document = {
    elementFromPoint: () => element,
    addEventListener: (_: string, listener: (event: unknown) => void) => clickListeners.push(listener),
    removeEventListener: (_: string, listener: (event: unknown) => void) => (clickListeners = clickListeners.filter((each) => each !== listener)),
  }
}
const pointer = (pointerType: string, target: Element, control: Element) => {
  let isPrevented = false
  return { pointerType, target, currentTarget: control, clientX: 1, clientY: 1, preventDefault: () => (isPrevented = true), isPrevented: () => isPrevented }
}
const browserClick = () => {
  let isStopped = false
  const event = { isTrusted: true, preventDefault: () => {}, stopPropagation: () => (isStopped = true) }
  for (const listener of clickListeners) listener(event)
  return isStopped
}

test('a press keeps the focus in the box, a mouse and a finger alike', () => {
  const control = new Element()
  for (const kind of ['mouse', 'touch']) {
    const down = pointer(kind, control, control)
    pressOverBox().onPointerDown(down as never)
    expect(down.isPrevented()).toBe(true)
  }
})

test('a press on a field lets the field take the focus', () => {
  const control = new Element()
  const down = pointer('touch', new Field(control), control)
  pressOverBox().onPointerDown(down as never)
  expect(down.isPrevented()).toBe(false)
})

test('a finger acts when it lifts, on the control under it, and the browser click after it is skipped wherever it lands', () => {
  const control = new Element()
  const row = new Element(control)
  under(row)
  pressOverBox().onPointerUp(pointer('touch', row, control) as never)
  expect(row.clicks).toBe(1)
  expect(browserClick()).toBe(true)
  expect(browserClick()).toBe(false)
})

test('a finger lifted off the control picks nothing', () => {
  const control = new Element()
  const row = new Element(control)
  under(new Element())
  pressOverBox().onPointerUp(pointer('touch', row, control) as never)
  expect(row.clicks).toBe(0)
})

test('a mouse acts in its own click', () => {
  const control = new Element()
  const row = new Element(control)
  under(row)
  pressOverBox().onPointerUp(pointer('mouse', row, control) as never)
  expect(row.clicks).toBe(0)
  expect(browserClick()).toBe(false)
})

test('a finger on a drawing inside a button acts on the button', () => {
  const control = new Element()
  const button = new Element(control)
  under(new Drawing(button) as never)
  pressOverBox().onPointerUp(pointer('touch', button, control) as never)
  expect(button.clicks).toBe(1)
})
