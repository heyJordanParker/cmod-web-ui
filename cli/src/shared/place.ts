/** Where a person is in a list of threads. The open thread stands in the address. */
export type Place = {
  /** The row every key acts on, marked by the pointer and the arrow keys alike. */
  readonly marked: string | undefined
  /** The row opened last, also while a link in it shows a thread with no row. It keeps its place, and on a phone its mark. */
  readonly last: string | undefined
  /** The thread the list's own keys opened. The cursor stays out of its box, so they go on. */
  readonly walked: string | undefined
  /** On a phone, from going back until a touch, news moves the list and not the row a person left. */
  readonly isHolding: boolean
  /** The rows as they last stood, so an answered one keeps its place while its thread is open. */
  readonly order: { readonly view: string; readonly threads: readonly string[] }
}

export type PlaceEvent =
  | { readonly type: 'point'; readonly thread: string | undefined }
  | { readonly type: 'open'; readonly thread: string; readonly isWriting: boolean }
  | { readonly type: 'close' }
  /** The list shows the row of the thread in the address. */
  | { readonly type: 'show'; readonly thread: string }
  /** The address holds another thread, or none, by whatever way. */
  | { readonly type: 'arrive'; readonly thread: string | undefined; readonly isPhone: boolean }
  | { readonly type: 'touch' }
  | { readonly type: 'list'; readonly view: string; readonly order: readonly string[] }

export const nowhere: Place = { marked: undefined, last: undefined, walked: undefined, isHolding: false, order: { view: '', threads: [] } }

function moved(place: Place, to: Partial<Place>): Place {
  return Object.entries(to).every(([key, value]) => place[key as keyof Place] === value) ? place : { ...place, ...to }
}

/** The one function that moves a person in a list. An event that changes nothing gives the same place back. */
export function placed(place: Place, event: PlaceEvent): Place {
  switch (event.type) {
    case 'point':
      return moved(place, { marked: event.thread })
    case 'open':
      return moved(place, { marked: event.thread, last: event.thread, walked: event.isWriting ? undefined : event.thread })
    case 'close':
      return moved(place, { marked: undefined, walked: undefined })
    case 'show':
      return moved(place, { last: event.thread })
    case 'arrive':
      return moved(place, { isHolding: event.thread === undefined && event.isPhone })
    case 'touch':
      return moved(place, { isHolding: false })
    case 'list': {
      const { view, threads } = place.order
      return view === event.view && threads.length === event.order.length && threads.every((thread, index) => thread === event.order[index]) ? place : { ...place, order: { view: event.view, threads: event.order } }
    }
  }
}
