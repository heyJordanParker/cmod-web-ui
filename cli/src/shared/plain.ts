import type { ActivityItem, BoardMessage, BoardThread } from './board.js'
import { threadPath } from './links.js'

/** One line of what a part holds, and the address its row opened. */
export type PlainLine = { readonly text: string; readonly to?: string }

const firstLine = (text: string): string => text.split('\n').find((line) => line.trim() !== '')?.trim() ?? ''

const writerOf = ({ author }: BoardMessage): string => (author.kind === 'person' ? 'Jordan' : author.name)

export const plainPost = (message: BoardMessage): PlainLine => ({ text: `${writerOf(message)}\n${message.text}` })

export const plainThread = ({ message, replies }: Pick<BoardThread, 'message' | 'replies'>): PlainLine[] => [message, ...replies].map(plainPost)

export const plainThreads = ({ threads }: { readonly threads: readonly { readonly message: BoardMessage }[] }, channel?: string): PlainLine[] =>
  threads.map(({ message }) => ({ text: firstLine(message.text), to: threadPath(message.id, { channel: channel ?? message.channel }) }))

export const plainActivity = (rows: readonly ActivityItem[]): PlainLine[] =>
  rows.map(({ thread, first, post }) => ({ text: [...new Set([first, post].map(({ text }) => firstLine(text)))].join('\n'), to: `/board?view=activity&${threadPath(thread, { at: post.id }).slice('/board?'.length)}` }))

const isPlain = (value: unknown): value is string | number => (typeof value === 'string' && value !== '') || typeof value === 'number'

const fieldsOf = (row: object): string => Object.entries(row).flatMap(([name, value]) => (isPlain(value) ? [`${name}: ${value}`] : [])).join(' · ')

/** Every row an answer of the server holds, two levels deep, for a screen with no plain form of its own. */
export function plainAnswer(answer: unknown): PlainLine[] {
  if (typeof answer !== 'object' || answer === null) return isPlain(answer) ? [{ text: String(answer) }] : []
  const parts = Array.isArray(answer) ? [answer] : [[answer], ...Object.values(answer).map((value: unknown) => (Array.isArray(value) ? value : [value]))]
  return parts.flat().flatMap((row: unknown) => (typeof row === 'object' && row !== null ? [{ text: fieldsOf(row) }] : [])).filter(({ text }) => text !== '')
}
