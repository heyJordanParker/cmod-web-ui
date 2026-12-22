import { describe, expect, test } from 'bun:test'
import { besidePlace, placeOf } from '../src/shared/board-place.js'

const kept = (search: Parameters<typeof placeOf>[0]) => placeOf(search) ?? null

describe('a clicked reference opens its thread beside the channel last open on the Board', () => {
  test('on the Board, the channel, the filter, or Activity stays', () => {
    expect(besidePlace({ channel: 'cmod', thread: 'th_a' }, kept({ channel: 'dent' }), 'rulebook')).toEqual({ channel: 'cmod', thread: 'th_a' })
    expect(besidePlace({ view: 'activity' }, kept({ channel: 'dent' }), 'rulebook')).toEqual({ view: 'activity' })
  })

  test('off the Board, the channel or the filter last open there', () => {
    expect(besidePlace({}, kept({ channel: 'dent' }), 'rulebook')).toEqual({ channel: 'dent' })
    expect(besidePlace({}, kept({ rules: [{ channels: ['cmod'], labels: ['stage=build'] }] }), 'rulebook')).toEqual({ rules: [{ channels: ['cmod'], labels: ['stage=build'] }] })
  })

  test("with no channel ever opened, the thread's own", () => {
    expect(besidePlace({}, null, 'rulebook')).toEqual({ channel: 'rulebook' })
  })

  test('the thread that was open is not remembered', () => {
    const search = { channel: 'dent', thread: 'th_old', at: 'th_old-2' }
    expect(besidePlace({}, kept(search), 'rulebook')).toEqual({ channel: 'dent' })
    expect(placeOf({})).toBeUndefined()
  })
})
