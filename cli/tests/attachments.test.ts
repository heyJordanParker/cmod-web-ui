import { describe, expect, test } from 'bun:test'
import { attachmentBytesMax, canSend, nameFor, sendable, triage } from '../src/shared/attachments.js'

const at = new Date('2026-12-19T16:40:12Z')

describe('pasting and dropping files into a message', () => {
  test("a pasted screenshot, which the browser names image.png, is named by when it was pasted", () => {
    expect(nameFor({ name: 'image.png', type: 'image/png' }, at)).toBe('Pasted image 2026-12-19 16.40.12.png')
    expect(nameFor({ name: '', type: 'image/jpeg' }, at)).toBe('Pasted image 2026-12-19 16.40.12.jpg')
  })

  test('a dropped file keeps its own name', () => {
    expect(nameFor({ name: 'CleanShot 2026-12-19.png', type: 'image/png' }, at)).toBe('CleanShot 2026-12-19.png')
  })

  test("a file over the Board's 4 MB is refused with its name and size, the rest are taken", () => {
    const { taken, refused } = triage([
      { name: 'a.png', type: 'image/png', size: 900_000 },
      { name: 'huge.png', type: 'image/png', size: attachmentBytesMax + 1 },
    ])
    expect(taken.map((file) => file.name)).toEqual(['a.png'])
    expect(refused).toEqual(['huge.png is 4.0 MB; the Board takes files up to 4 MB'])
  })

  test('a message sends once its files are uploaded, and a picture alone is a message', () => {
    expect(canSend('', [{ status: 'ready', id: 'f1', name: 'a.png' }])).toBe(true)
    expect(canSend('look', [{ status: 'uploading', name: 'a.png' }])).toBe(false)
    expect(canSend('look', [{ status: 'failed', name: 'a.png' }])).toBe(false)
    expect(canSend('', [])).toBe(false)
    expect(canSend('look', [])).toBe(true)
  })

  test('the post carries the uploaded ids, and a picture without words is titled by its name', () => {
    expect(sendable('look at this', [{ status: 'ready', id: 'f1', name: 'a.png' }])).toEqual({ text: 'look at this', attachments: ['f1'] })
    expect(sendable('  ', [{ status: 'ready', id: 'f1', name: 'a.png' }, { status: 'ready', id: 'f2', name: 'b.png' }])).toEqual({ text: 'a.png, b.png', attachments: ['f1', 'f2'] })
    expect(sendable('words', [])).toEqual({ text: 'words' })
  })
})
