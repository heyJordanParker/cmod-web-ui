import { describe, expect, test } from 'bun:test'
import type { ActivityItem, BoardMessage } from '../src/shared/board.js'
import { faultOf, faultSchema, promptOf } from '../src/shared/fault.js'
import { plainActivity, plainAnswer, plainThread, plainThreads } from '../src/shared/plain.js'

const post = (id: string, text: string, name = 'dent') => ({ id, channel: 'dent', text, author: { kind: 'agent', handle: name, name } }) as unknown as BoardMessage

describe('a part that can not be drawn', () => {
  test('shows each post of a thread as its writer sent it', () => {
    expect(plainThread({ message: post('th_1', '**Done**\n- one'), replies: [post('th_1-2', 'and [two](x)', 'cmod')] })).toEqual([{ text: 'dent\n**Done**\n- one' }, { text: 'cmod\nand [two](x)' }])
  })

  test('shows the title of each thread in a channel, and a line opens its thread', () => {
    expect(plainThreads({ threads: [{ message: post('th_1', '\nThe checkout fails\nmore') }] })).toEqual([{ text: 'The checkout fails', to: '/board?channel=dent&thread=th_1' }])
  })

  test('shows what each row of Activity asks, and a line opens the post that put it there', () => {
    const row = { thread: 'th_1', first: post('th_1', 'The checkout fails'), post: post('th_1-2', 'Shall I fix it?') } as unknown as ActivityItem
    expect(plainActivity([row])).toEqual([{ text: 'The checkout fails\nShall I fix it?', to: '/board?view=activity&thread=th_1&at=th_1-2' }])
  })

  test('shows every row of a list the screen has no plain form for', () => {
    expect(plainAnswer({ here: 'mac', machines: [{ name: 'studio', sessions: 3, inner: {} }, { name: 'devbox' }] })).toEqual([{ text: 'here: mac' }, { text: 'name: studio · sessions: 3' }, { text: 'name: devbox' }])
  })
})

describe('an error the page sends', () => {
  test('fits what the server takes, however long it is', () => {
    const error = new Error('x'.repeat(5_000))
    expect(faultSchema.safeParse(faultOf('a post', error, 'v1', 'y'.repeat(20_000))).success).toBe(true)
  })

  test('tells the agent which part failed and why', () => {
    const said = promptOf(faultOf('a post', new Error('Invalid URL'), 'v1'))
    expect(said).toContain('a post')
    expect(said).toContain('Error: Invalid URL')
  })
})
