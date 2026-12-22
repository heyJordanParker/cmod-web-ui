import { describe, expect, test } from 'bun:test'
import { pictureSrc, unplaced } from '../src/shared/pictures.js'

describe('a picture placed in a post', () => {
  test("loads from the Board when it names one of the Board's", () => {
    expect(pictureSrc('attachment:6649fe37-ab12')).toBe('/api/board/attachments/6649fe37-ab12')
  })

  test('keeps an address on the web', () => {
    expect(pictureSrc('https://example.com/chart.png')).toBe('https://example.com/chart.png')
  })

  test('is left out of the attachments below the text, and the others stay', () => {
    expect(unplaced('See ![old](attachment:a-1).', [{ id: 'a-1' }, { id: 'b-2' }])).toEqual([{ id: 'b-2' }])
  })
})
