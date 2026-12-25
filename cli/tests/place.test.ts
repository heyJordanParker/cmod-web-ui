import { describe, expect, test } from 'bun:test'
import { nowhere, placed, type Place, type PlaceEvent } from '../src/shared/place.js'

const after = (...events: PlaceEvent[]): Place => events.reduce(placed, nowhere)

describe('the place in a list', () => {
  test('a pointer marks a row and opens nothing', () => {
    expect(after({ type: 'point', thread: 'a' })).toEqual({ ...nowhere, marked: 'a' })
  })

  test('a row a person presses is marked, stays the one opened last, and takes the cursor', () => {
    expect(after({ type: 'open', thread: 'a', isWriting: true })).toMatchObject({ marked: 'a', last: 'a', walked: undefined })
  })

  test('a thread the arrow keys open keeps the cursor out of its box, and the next press puts it in', () => {
    const walked = after({ type: 'open', thread: 'a', isWriting: true }, { type: 'open', thread: 'b', isWriting: false })
    expect(walked).toMatchObject({ marked: 'b', last: 'b', walked: 'b' })
    expect(placed(walked, { type: 'open', thread: 'b', isWriting: true }).walked).toBeUndefined()
  })

  test('back on a phone holds the row opened last in view, until a touch', () => {
    const back = after({ type: 'open', thread: 'a', isWriting: true }, { type: 'close' }, { type: 'arrive', thread: undefined, isPhone: true })
    expect(back).toMatchObject({ marked: undefined, last: 'a', isHolding: true })
    expect(placed(back, { type: 'touch' }).isHolding).toBe(false)
    expect(placed(back, { type: 'arrive', thread: 'b', isPhone: true }).isHolding).toBe(false)
  })

  test('back on a Mac holds nothing', () => {
    expect(after({ type: 'open', thread: 'a', isWriting: true }, { type: 'arrive', thread: undefined, isPhone: false }).isHolding).toBe(false)
  })

  test('a link to a thread with no row leaves the row opened last', () => {
    expect(after({ type: 'show', thread: 'a' }, { type: 'arrive', thread: 'linked', isPhone: true })).toMatchObject({ last: 'a' })
  })

  test('another view forgets the mark and the order, and keeps the row opened last', () => {
    const listed = after({ type: 'open', thread: 'a', isWriting: true }, { type: 'list', view: 'unread', order: ['a', 'b'] })
    expect(listed.order).toEqual({ view: 'unread', threads: ['a', 'b'] })
    expect(placed(listed, { type: 'point', thread: undefined })).toMatchObject({ marked: undefined, last: 'a' })
    expect(placed(listed, { type: 'list', view: 'all', order: ['b'] }).order).toEqual({ view: 'all', threads: ['b'] })
  })

  test('an event that changes nothing gives the same place back, so nothing draws again', () => {
    const place = after({ type: 'open', thread: 'a', isWriting: false }, { type: 'list', view: 'unread', order: ['a'] })
    for (const event of [{ type: 'point', thread: 'a' }, { type: 'show', thread: 'a' }, { type: 'touch' }, { type: 'list', view: 'unread', order: ['a'] }, { type: 'arrive', thread: 'a', isPhone: true }] satisfies PlaceEvent[]) expect(placed(place, event)).toBe(place)
  })
})
