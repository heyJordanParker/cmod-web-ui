import { describe, expect, test } from 'bun:test'
import { blockersText, isBlocked, isWaitingOnYou, questionIn, type Blocker } from '../src/shared/blockers.js'

const by = 'person+ag_owner'

const since = '2026-12-22T10:00:00Z'

const you: Blocker = { kind: 'person', by, since }

const post = (id: string, createdAt: string, actor = by) => ({ id, createdAt, by: { actor } })

describe('what a task waits on', () => {
  test('a task nothing blocks waits on no one', () => {
    expect(isBlocked({ blocked: null, blockedBy: [] })).toBe(false)
    expect(isWaitingOnYou({ blocked: null, blockedBy: [] })).toBe(false)
  })

  test('a task blocked by an agent is blocked and does not wait on you', () => {
    const task = { blockedBy: [{ kind: 'agent', agent: 'ag_dent', by, since } as const] }
    expect(isBlocked(task)).toBe(true)
    expect(isWaitingOnYou(task)).toBe(false)
  })

  test('a task blocked by you and a thread waits on you', () => {
    expect(isWaitingOnYou({ blockedBy: [{ kind: 'thread', thread: 'th_a', by, since }, you] })).toBe(true)
  })

  test('each blocker reads as the thing it waits on', () => {
    expect(blockersText({ blockedBy: [{ kind: 'agent', agent: 'person+ag_dent', by, since }, { kind: 'thread', thread: 'th_a', by, since }, { kind: 'reply', reply: 'th_a-1', by, since }, { kind: 'check', command: 'npm view x', by, since }] })).toBe('@[person+ag_dent]\n\n#th_a\n\n#th_a-1\n\n`npm view x`')
  })

  test('the question is the first post, until you answered it, then the last post its asker wrote before it blocked the task', () => {
    const posts = [post('root', '2026-12-22T08:00:00Z'), post('answer', '2026-12-22T08:30:00Z', 'person'), post('question', '2026-12-22T09:59:00Z'), post('other', '2026-12-22T09:59:30Z', 'person+ag_x'), post('later', '2026-12-22T11:00:00Z')]
    expect(questionIn({ blockedBy: [you] }, posts)).toBe('question')
    expect(questionIn({ blockedBy: [you] }, posts.filter(({ id }) => id !== 'answer'))).toBe('root')
    const [, ...replies] = posts
    const filed = post('filed', '2026-12-22T08:00:00Z', 'person+ag_x')
    expect(questionIn({ blockedBy: [you] }, [{ ...filed, editedAt: '2026-12-22T09:00:00Z' }, ...replies])).toBe('filed')
    expect(questionIn({ blockedBy: [you] }, [filed, ...replies])).toBe('question')
  })
})
