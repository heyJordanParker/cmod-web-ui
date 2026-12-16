import { promptOf } from '../shared/prompts.js'
import type { Message, Turn } from '../shared/schemas.js'

export type HistoryRow = {
  readonly id: string
  readonly at: string
  readonly prompt: string
  readonly seconds: number | null
  readonly calls: Readonly<Record<string, number>>
  readonly reply: string
  readonly from: string | null
  readonly hasDetails: boolean
}

const plain = (line: string) =>
  line
    .replace(/<[^>]+>/g, '')
    .replace(/\[![a-z]+\]/gi, '')
    .replace(/^[\s>#*-]+/, '')
    .replace(/\*\*|__|`/g, '')
    .trim()

const firstLine = (text: string) => text.split('\n').map(plain).find((line) => line !== '') ?? ''

export function historyOf(turns: readonly Turn[], messages: readonly Message[]): HistoryRow[] {
  const byTurn = new Map<string, Message[]>()
  for (const message of messages) {
    if (message.turn === undefined) continue
    const listed = byTurn.get(message.turn) ?? []
    listed.push(message)
    byTurn.set(message.turn, listed)
  }
  return turns
    .flatMap((turn) => {
      const prompt = turn.prompt
      if (prompt === undefined) return []
      const inTurn = byTurn.get(prompt.id)
      const calls: Record<string, number> = {}
      for (const message of inTurn ?? []) if (message.type === 'toolCall' && message.name !== undefined) calls[message.name] = (calls[message.name] ?? 0) + 1
      const reply = inTurn?.findLast((message) => message.type === 'reply')?.text ?? ''
      const opened = Date.parse(turn.openedAt ?? prompt.at)
      const closed = turn.closedAt === undefined ? Number.NaN : Date.parse(turn.closedAt)
      return [{ id: prompt.id, at: prompt.at, prompt: firstLine(promptOf(prompt).text), from: promptOf(prompt).from ?? null, seconds: Number.isNaN(closed) ? null : Math.round((closed - opened) / 1000), calls, reply: firstLine(reply), hasDetails: inTurn !== undefined }]
    })
    .reverse()
}
