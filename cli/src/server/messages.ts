import { mostMessages, type Message } from '../shared/schemas.js'

const before = 50

export async function messagesHolding(id: string, last: number, read: (last: number) => Promise<Message[]>): Promise<Message[]> {
  const newest = await read(last)
  for (let page = newest, size = last; ; page = await read(size)) {
    const index = page.findIndex((message) => message.id === id)
    if (index !== -1) return size === last ? page : page.slice(Math.max(0, index - before))
    if (page.length < size || size >= mostMessages) return newest
    size = Math.min(size * 2, mostMessages)
  }
}
