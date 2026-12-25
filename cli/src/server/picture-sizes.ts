import { imageSize } from 'image-size'
import { downloadSchema, type BoardThread } from '../shared/board.js'
import { placedIn, type PictureSize } from '../shared/pictures.js'
import { app } from './callers.js'
import { call } from './cmod.js'

/** An attachment never changes, so its size is read once. A file that is no picture has none. */
const known = new Map<string, Promise<PictureSize | undefined>>()

export function sizeIn(bytes: Uint8Array): PictureSize | undefined {
  try {
    const { width, height, orientation = 1 } = imageSize(bytes)
    return orientation > 4 ? { width: height, height: width } : { width, height }
  } catch {
    return undefined
  }
}

const sizeOf = (id: string): Promise<PictureSize | undefined> => {
  const size =
    known.get(id) ??
    call(downloadSchema, 'cmod/Board', 'download', [app(), id]).then(
      ({ data }) => sizeIn(Buffer.from(data, 'base64')),
      () => void known.delete(id),
    )
  known.set(id, size)
  return size
}

/** The size of every picture in a thread, so the page holds its place before it loads. */
export async function sizesIn(thread: BoardThread): Promise<Record<string, PictureSize>> {
  const ids = new Set([thread.message, ...thread.replies].flatMap(({ text, attachments }) => [...placedIn(text), ...attachments.filter(({ type }) => type.startsWith('image/')).map(({ id }) => id)]))
  const sizes = await Promise.all([...ids].map(async (id) => [id, await sizeOf(id)] as const))
  return Object.fromEntries(sizes.flatMap(([id, size]) => (size === undefined ? [] : [[id, size]])))
}
