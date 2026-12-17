import { expect, test } from 'bun:test'
import { keysFor, waitingOf } from '../src/server/waiting.js'

const screen = `❯ Use the McpEvents tool to subscribe to the board.message event

⏺ I'll subscribe now.
────────────────────────────────────────
 Tool use
 events-probe - board.message (MCP event)

 About board.message:
 │ A message posted in a Board thread this session follows.

 When an event arrives, Claude can act with your current permissions. Time limit: 30m.

 Do you want to allow Claude to subscribe to board.message (events-probe)?
 ❯ No
   Yes

 tab to amend · ctrl+x r to report unwanted prompt · esc to cancel
──────────────────────────────────────── ev-auto ─`

test('a permission dialog reads as its question and its choices', () => {
  expect(waitingOf(screen)).toEqual({ question: 'Do you want to allow Claude to subscribe to board.message (events-probe)?', choices: ['No', 'Yes'], selected: 0 })
})

test('numbered choices drop their numbers', () => {
  const numbered = ' Do you want to proceed?\n ❯ 1. Yes\n   2. Yes, and don’t ask again for git push\n   3. No, and tell Claude what to do differently\n'
  expect(waitingOf(numbered)?.choices).toEqual(['Yes', 'Yes, and don’t ask again for git push', 'No, and tell Claude what to do differently'])
})

test('picking a choice moves from the selected one and presses Enter', () => {
  const waiting = { question: 'q?', choices: ['No', 'Yes'], selected: 0 }
  expect(keysFor(waiting, 1)).toBe('\u001b[B\r')
  expect(keysFor(waiting, 0)).toBe('\r')
})
