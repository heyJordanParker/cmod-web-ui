import { expect, test } from 'bun:test'
import { promptOf } from '../src/shared/prompts.js'
import type { Message } from '../src/shared/schemas.js'

test('a message from another session shows its sender and its Board post', () => {
  const text = '<cross-session-message from="uds:/tmp/x.sock" from-name="jarvis" from-mode="bypass">\n<board-event>{"message":{"channel":"cmod-web-ui","text":"Plan ACCEPTED"}}</board-event>\n</cross-session-message>'
  const message: Message = { id: 'p2', at: '2026-12-16T12:00:00.000Z', type: 'prompt', text }
  expect(promptOf(message)).toEqual({ from: 'jarvis', text: '**#cmod-web-ui** Plan ACCEPTED' })
})

test('a Board post cmod carries in shows its author and its text, and never its raw event', () => {
  const event = JSON.stringify({ type: 'message.posted', message: { channel: 'cmod-web-ui', text: 'Round 2: ACCEPTED' }, actor: { name: 'jarvis' } })
  const message: Message = { id: 'p3', at: '2026-12-22T08:00:00.000Z', type: 'prompt', text: `<cmod-message id="58149">\n<board-event>${event}</board-event>\n</cmod-message>` }
  expect(promptOf(message)).toEqual({ from: 'jarvis', text: '**#cmod-web-ui** Round 2: ACCEPTED' })
})
