import { describe, expect, test } from 'bun:test'
import { sizeIn } from '../src/server/picture-sizes.js'
import { boxOf, pictureSrc, placedIn, unplaced } from '../src/shared/pictures.js'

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

describe('the place a picture holds before it loads', () => {
  test('is read from its first bytes, and a file that is no picture has none', () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
    expect(sizeIn(png)).toEqual({ width: 1, height: 1 })
    expect(sizeIn(Buffer.from('plain text'))).toBeUndefined()
  })

  test('is as wide as the picture, until it would be wider than 480 px or taller than 420 px', () => {
    expect(boxOf({ width: 300, height: 200 })).toEqual({ width: 300, aspectRatio: '300 / 200' })
    expect(boxOf({ width: 2270, height: 340 })).toEqual({ width: 480, aspectRatio: '2270 / 340' })
    expect(boxOf({ width: 1000, height: 2100 })).toEqual({ width: 200, aspectRatio: '1000 / 2100' })
  })

  test('is known for each picture the text places', () => {
    expect(placedIn('![a](attachment:a-1) then ![b](attachment:b_2)')).toEqual(['a-1', 'b_2'])
  })
})
