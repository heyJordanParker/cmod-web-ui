import { describe, expect, test } from 'bun:test'
import { attachedIn, attachmentBytesMax, canSend, nameFor, placeOf, sendable, triage } from '../src/shared/attachments.js'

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
    const statusOf = (id: string) => ({ f1: 'ready', f2: 'uploading', f3: 'failed' } as const)[id] ?? 'ready'
    expect(canSend('[a.png](attachment:f1)', statusOf)).toBe(true)
    expect(canSend('look [a.png](attachment:f1) [b.png](attachment:f2)', statusOf)).toBe(false)
    expect(canSend('look [c.png](attachment:f3)', statusOf)).toBe(false)
    expect(canSend(' ', statusOf)).toBe(false)
    expect(canSend('look', statusOf)).toBe(true)
  })

  test('a post carries each file its text holds once, and no file that was deleted from it', () => {
    expect(sendable('[a.png](attachment:f1) is wrong, and [b.png](attachment:f2) is right, unlike [a.png](attachment:f1)').attachments).toEqual(['f1', 'f2'])
    expect(sendable('words')).toEqual({ text: 'words' })
  })

  test('a file named with brackets still stands in the text', () => {
    expect(attachedIn(`see ${placeOf({ id: 'f1', name: 'shot [final].png' })}`)).toEqual([{ id: 'f1', name: 'shot  final .png' }])
  })
})
