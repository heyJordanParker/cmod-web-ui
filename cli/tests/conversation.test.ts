import { expect, test } from 'bun:test'
import { historyOf } from '../src/server/history.js'
import { promptOf } from '../src/shared/prompts.js'
import type { Message } from '../src/shared/schemas.js'

const prompt: Message = { id: 'p1', at: '2026-12-16T12:00:00.000Z', type: 'prompt', text: 'Run the suite' }

const calls: Message[] = [
  { id: 'c1', at: '2026-12-16T12:00:01.000Z', type: 'toolCall', name: 'Bash', callId: 't1', input: { command: 'bun test' }, turn: 'p1' },
  { id: 'r1', at: '2026-12-16T12:00:05.000Z', type: 'toolResult', name: 'Bash', callId: 't1', output: '12 pass', turn: 'p1' },
  { id: 'c2', at: '2026-12-16T12:00:06.000Z', type: 'toolCall', name: 'Read', callId: 't2', input: { file_path: 'a.ts' }, turn: 'p1' },
  { id: 'a1', at: '2026-12-16T12:00:09.000Z', type: 'reply', text: '\nThe suite passed 12/12.\nNothing else changed.', turn: 'p1' },
]

test('History lists each prompt with what Claude did for it and its first reply line', () => {
  expect(historyOf([{ prompt, openedAt: prompt.at, closedAt: '2026-12-16T12:00:10.000Z' }], [prompt, ...calls])).toEqual([
    { id: 'p1', at: prompt.at, prompt: 'Run the suite', from: null, seconds: 10, calls: { Bash: 1, Read: 1 }, reply: 'The suite passed 12/12.', hasDetails: true },
  ])
})

test('a message from another session shows its sender and its Board post', () => {
  const text = '<cross-session-message from="uds:/tmp/x.sock" from-name="jarvis" from-mode="bypass">\n<board-event>{"message":{"channel":"cmod-web-ui","text":"Plan ACCEPTED"}}</board-event>\n</cross-session-message>'
  expect(promptOf({ id: 'p2', at: prompt.at, type: 'prompt', text })).toEqual({ from: 'jarvis', text: '**#cmod-web-ui** Plan ACCEPTED' })
})

test('History shows a reply opened by a callout as its first sentence', () => {
  const reply: Message = { id: 'a2', at: '2026-12-16T12:00:09.000Z', type: 'reply', text: '> [!IMPORTANT]\n> The **three** UI projects now go through plan review.', turn: 'p1' }
  expect(historyOf([{ prompt }], [prompt, reply])[0]?.reply).toBe('The three UI projects now go through plan review.')
})
