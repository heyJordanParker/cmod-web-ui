import { describe, expect, test } from 'bun:test'
import { nextRow, reachOf, rowAfter, unreadCount, unreadIn, unreadRows, withOpen, type Why } from '../src/shared/activity.js'
import type { Task } from '../src/shared/board.js'

const jordan = { actor: 'person' }
const agent = { actor: 'person+ag_a' }
const tagged = [{ kind: 'person', id: 'person', start: 0, end: 9 }]

const post = (id: string, minute: number, more: Record<string, unknown> = {}) => ({ id, createdAt: `2026-12-22T10:${String(minute).padStart(2, '0')}:00Z`, editedAt: null, by: agent, labels: {}, text: '', reactions: {}, ...more })

const askedAt = (minute: number): Task => ({ state: 'waiting', for: 'person+ag_a', blockedBy: [{ kind: 'person', by: agent.actor, since: `2026-12-22T10:${String(minute).padStart(2, '0')}:00Z` }] })

const item = (more: Record<string, unknown> = {}, first: Record<string, unknown> = {}) => ({ reasons: [] as string[], unread: 0, mentions: 0, unreadFrom: null as string | null, first: { by: agent, labels: {}, ...first }, ...more })

describe('what reaches a person in Activity', () => {
  test('an answer that does not tag them does not', () => {
    expect(reachOf(item({ reasons: ['answer', 'task', 'reaction'], unread: 1, mentions: 1, unreadFrom: 'b' }), [post('a', 0), post('b', 1)])).toBeUndefined()
  })

  const twice = [post('a', 0), post('b', 1, { references: tagged }), post('c', 2), post('d', 3, { references: tagged })]

  test('a tag does, at the newest one, and reading it changes nothing', () => {
    const unread = reachOf(item({ reasons: ['mention'], unread: 3, mentions: 2, unreadFrom: 'b' }), twice)
    expect(unread).toMatchObject({ why: 'tag', post: 'd', isUnread: true })
    expect(reachOf(item({ reasons: ['mention'] }), twice)).toEqual(unread)
  })

  test('a tag stops once they reply, until they mark it unread', () => {
    const answered = [...twice, post('e', 4, { by: jordan })]
    expect(reachOf(item({ reasons: ['mention'] }), answered)).toMatchObject({ why: 'tag', post: 'd', isUnread: false })
    expect(reachOf(item({ reasons: ['mention'], unread: 1, mentions: 1, unreadFrom: 'd' }), answered)).toMatchObject({ why: 'tag', post: 'd', isUnread: true })
    expect(reachOf(item({ reasons: ['mention'] }), [...answered, post('f', 5, { references: tagged })])).toMatchObject({ post: 'f', isUnread: true })
  })

  test('their reaction to the tag answers it as a reply does', () => {
    const reacted = [post('a', 0), post('b', 1, { references: tagged, reactions: { thumbs_up: ['person'] } })]
    expect(reachOf(item({ reasons: ['mention'] }), reacted)).toMatchObject({ why: 'tag', isUnread: false })
    expect(reachOf(item({ reasons: ['mention'] }), [...reacted, post('c', 2, { references: tagged })])).toMatchObject({ post: 'c', isUnread: true })
    expect(reachOf(item({ reasons: ['mention'] }), [post('a', 0, { references: tagged, reactions: { eyes: [agent.actor] } })])).toMatchObject({ isUnread: true })
  })

  test('a question with no post marked as one opens at the last post that speaks to no other agent', () => {
    const posts = [post('a', 0), post('z', 0, { by: jordan }), post('b', 1), post('c', 2, { references: [{ kind: 'agent', id: 'ag_b', start: 0, end: 9 }] })]
    expect(reachOf(item({ reasons: ['review'] }, { task: askedAt(5) }), posts)).toMatchObject({ why: 'question', post: 'b' })
    const rewritten = posts.map((each) => (each.id === 'a' ? { ...each, editedAt: '2026-12-22T10:04:00Z' } : each))
    expect(reachOf(item({ reasons: ['review'] }, { task: askedAt(5) }), rewritten)).toMatchObject({ post: 'a' })
  })

  test('a tag in a Proposal, Question, or Options post waits on their answer, also after a later tag', () => {
    const asked = [post('a', 0), post('b', 1, { references: tagged, labels: { question: 'hashtag' } }), post('c', 2, { references: tagged })]
    expect(reachOf(item({ reasons: ['mention'] }), asked)).toMatchObject({ why: 'question', post: 'b', label: 'question', since: '2026-12-22T10:01:00Z' })
    expect(reachOf(item({ reasons: ['mention'] }), [...asked, post('d', 3, { by: jordan })])).toMatchObject({ why: 'tag', isUnread: false })
  })

  test('a reply does in a thread they followed by hand, also one they posted or are assigned to, and in no other', () => {
    const [reasons, posts] = [['thread'], [post('a', 0), post('b', 1)]]
    const unread = { reasons, unread: 1, unreadFrom: 'b' }
    expect(reachOf(item(unread), posts)).toMatchObject({ why: 'follow', post: 'b', isUnread: true })
    expect(reachOf(item({ reasons }), posts)).toMatchObject({ why: 'follow', post: 'b', isUnread: true })
    expect(reachOf(item({ reasons }), [...posts, post('c', 2, { by: jordan })])).toMatchObject({ why: 'follow', isUnread: false })
    expect(reachOf(item(unread, { by: jordan }), posts)).toMatchObject({ why: 'follow', post: 'b', isUnread: true })
    expect(reachOf(item(unread, { task: { state: 'ready', for: 'person', blockedBy: [] } }), posts)).toMatchObject({ why: 'follow', post: 'b', isUnread: true })
    expect(reachOf(item({ unread: 1, unreadFrom: 'b' }, { by: jordan }), posts)).toBeUndefined()
  })
})

describe('an answer or a result', () => {
  const answer = (id: string, minute: number, label = 'answer') => post(id, minute, { references: tagged, labels: { [label]: 'hashtag' } })
  const proposal = post('a', 0, { labels: { proposal: 'hashtag' } })
  const asks = post('b', 2, { by: jordan })

  test('names a tag, asks nothing, and leaves once they reply', () => {
    for (const label of ['answer', 'result']) {
      expect(reachOf(item({ reasons: ['mention'] }), [post('a', 0), answer('b', 1, label)])).toMatchObject({ why: 'tag', post: 'b', label, isUnread: true })
      expect(reachOf(item({ reasons: ['mention'] }), [post('a', 0), answer('b', 1, label), post('c', 2, { by: jordan })])).toMatchObject({ why: 'tag', label, isUnread: false })
    }
  })

  test('never takes the place of the Proposal that still waits', () => {
    for (const minute of [1, 9]) expect(reachOf(item({ reasons: ['mention'] }, { task: askedAt(minute) }), [proposal, asks, answer('c', 4)])).toMatchObject({ why: 'question', post: 'a', label: 'proposal' })
    expect(reachOf(item({ reasons: ['mention'] }), [proposal, asks, answer('c', 4)])).toMatchObject({ why: 'tag', post: 'c', label: 'answer' })
  })

  test('never puts an older note in the place of what waits, when the thread is blocked on them again', () => {
    const asked = (id: string, minute: number) => post(id, minute, { by: jordan })
    const waits = (posts: ReturnType<typeof post>[]) => reachOf(item({ reasons: ['mention'] }, { task: askedAt(20) }), posts)
    for (const labels of [{ proposal: 'hashtag' }, {}]) {
      const label = 'proposal' in labels ? 'proposal' : null
      const start = [post('a', 0, { labels, editedAt: '2026-12-22T10:03:00Z' }), post('note', 2)]
      expect(waits([...start, asked('b', 5), answer('c', 6)])).toMatchObject({ why: 'question', post: 'a', label })
      expect(waits([...start, asked('b', 5), asked('b2', 6), post('note2', 7), answer('c', 8), asked('d', 9), answer('e', 10)])).toMatchObject({ why: 'question', post: 'a', label })
    }
    const start = [post('a', 0, { labels: { proposal: 'hashtag' } }), post('note', 2)]
    expect(waits([...start, asked('b', 5), answer('c', 6), post('d', 7, { labels: { question: 'hashtag' } })])).toMatchObject({ post: 'd', label: 'question' })
    expect(waits([...start, asked('b', 5), answer('c', 6), asked('yes', 7), post('d', 8)])).toMatchObject({ post: 'd', label: null })
  })

  test('is never the label of a row that waits, also when no post in it asks', () => {
    expect(reachOf(item({ reasons: ['mention'] }, { task: askedAt(9) }), [post('a', 0, { by: jordan }), answer('b', 1)])).toMatchObject({ why: 'question', label: null })
  })
})

describe('the post a question opens at', () => {
  const question = (posts: ReturnType<typeof post>[], task = askedAt(9)) => reachOf(item({ reasons: ['review'] }, { task }), posts)

  test('is the Proposal, not the note after it', () => {
    expect(question([post('a', 0, { labels: { proposal: 'hashtag' } }), post('b', 5)])).toMatchObject({ why: 'question', post: 'a', label: 'proposal', since: '2026-12-22T10:09:00Z', isUnread: true })
  })

  test('is the newer question once they answered the Proposal', () => {
    const answered = [post('a', 0, { labels: { proposal: 'hashtag' } }), post('b', 5, { by: jordan }), post('c', 7)]
    expect(question(answered)).toMatchObject({ post: 'c', label: null })
  })

  test('is the Proposal again when it was revised after their reply', () => {
    const revised = [post('a', 0, { labels: { proposal: 'hashtag' }, editedAt: '2026-12-22T10:06:00Z' }), post('b', 5, { by: jordan }), post('c', 7)]
    expect(question(revised)).toMatchObject({ post: 'a' })
  })

  test('is the post the agent links as it asks', () => {
    const posts = [post('a', 0, { labels: { proposal: 'hashtag' } }), post('b', 5), post('c', 9, { references: [...tagged, { kind: 'thread', id: 'b', start: 10, end: 20 }] })]
    expect(question(posts)).toMatchObject({ post: 'b' })
  })
})

const row = (thread: string, why: Why, at: string, more: { since?: string; isUnread?: boolean; channel?: string } = {}) => ({ thread, why, at, since: more.since ?? null, isUnread: more.isUnread ?? true, first: { channel: more.channel ?? 'dent' } })

const rows = [row('follow', 'follow', '9'), row('tag', 'tag', '5'), row('newer tag', 'tag', '6', { channel: 'cmod' }), row('new question', 'question', '8', { since: '8' }), row('old question', 'question', '7', { since: '2' }), row('read tag', 'tag', '9', { isUnread: false })]

describe('the Unread list', () => {
  const ids = unreadRows(rows).map((each) => each.thread)

  test('holds the longest wait first, then tags, then followed threads', () => {
    expect(ids).toEqual(['old question', 'new question', 'newer tag', 'tag', 'follow'])
  })

  test('is as long as the red number says, and each channel counts its own rows', () => {
    expect(unreadCount(rows)).toBe(5)
    expect(unreadCount([row('just answered', 'question', '5', { since: '5', isUnread: false })])).toBe(0)
    expect([...unreadIn(rows)]).toEqual([['dent', 4], ['cmod', 1]])
  })

  test('keeps the open row in its place until another opens', () => {
    const before = unreadRows(rows)
    const after = before.filter((each) => each.thread !== 'newer tag')
    expect(withOpen(after, before, 'newer tag', after)).toEqual(before)
    expect(withOpen(after, before, 'tag', after)).toEqual(after)
  })

  test('an answered row stops waiting while its thread is still open', () => {
    const [asked, answered] = [row('a', 'question', '5', { since: '5' }), row('a', 'tag', '5', { isUnread: false })]
    expect(withOpen([], [asked], 'a', [answered])).toEqual([answered])
  })

  test('opens the row below next, then the first one left, then none', () => {
    const list = [{ thread: 'a' }, { thread: 'b' }]
    expect(rowAfter(list, 'a')?.thread).toBe('b')
    expect(rowAfter(list, 'b')?.thread).toBe('a')
    expect(rowAfter([{ thread: 'a' }], 'a')).toBeUndefined()
  })

  test('up and down stop at the ends', () => {
    expect([nextRow(ids, undefined, 1), nextRow(ids, ids[0], 1), nextRow(ids, ids[0], -1), nextRow(ids, 'follow', 1)]).toEqual([ids[0], ids[1], ids[0], 'follow'])
  })
})
