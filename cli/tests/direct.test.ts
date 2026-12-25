import { expect, test } from 'bun:test'
import { moved, sectionMoved, sectionsOf } from '../src/shared/board-sections.js'
import { agentIn, channelLabel, directsIn, goesOn } from '../src/shared/direct.js'

const names = (sections: readonly { readonly id: string; readonly channels: readonly string[] }[]) => sections.map(({ id, channels }) => `${id}: ${channels.join(' ')}`.trim())

const work = { id: 'work', name: 'Work', channels: ['dent'] }

test('Direct messages is the last section, under Channels, for a person who never moved one', () => {
  expect(names(sectionsOf([], ['cmod', 'dent']))).toEqual(['channels: cmod dent', 'direct-messages:'])
  expect(names(sectionsOf([work, { id: 'channels', name: 'Channels', channels: ['cmod'] }], ['cmod', 'dent', 'new']))).toEqual(['work: dent', 'channels: cmod new', 'direct-messages:'])
})

test('a section moves over the one it is dropped on, up or down, and keeps its place in the saved layout', () => {
  const sections = sectionsOf([work], ['cmod', 'dent'])
  const up = sectionMoved(sections, 'direct-messages', 'work')
  expect(names(sectionsOf(up, ['cmod', 'dent']))).toEqual(['direct-messages:', 'work: dent', 'channels: cmod'])
  expect(names(sectionMoved(up, 'direct-messages', 'work'))).toEqual(['work: dent', 'direct-messages:', 'channels: cmod'])
  expect(names(moved(up, 'dent', 'channels', 'cmod'))).toEqual(['direct-messages:', 'work:', 'channels: dent cmod'])
})

test('a direct message is named by its agent, and never as a channel', () => {
  expect([agentIn('dm/ag_dent'), agentIn('dent'), channelLabel('dm/ag_dent'), channelLabel('dent')]).toEqual(['ag_dent', undefined, 'Direct message', '#dent'])
})

test('the newest conversation is on top, under one just added', () => {
  const at = (channel: string, time: string) => ({ channel, at: time })
  const listed = [at('dent', '2026-12-25T12:00:00.000Z'), at('dm/ag_a', '2026-12-25T10:00:00.000Z'), at('dm/ag_b', '2026-12-25T11:00:00.000Z'), at('dm/ag_new', '1970-01-01T00:00:00.000Z')]
  expect(directsIn(listed, new Map([['dm/ag_a', '2026-12-25T13:00:00.000Z']])).map(({ agent }) => agent)).toEqual(['ag_new', 'ag_a', 'ag_b'])
})

test('messages of one writer within five minutes are one group', () => {
  const post = (actor: string, createdAt: string) => ({ by: { actor }, createdAt })
  const first = post('person', '2026-12-25T12:00:00.000Z')
  expect([goesOn(undefined, first), goesOn(first, post('person', '2026-12-25T12:04:59.000Z')), goesOn(first, post('person', '2026-12-25T12:05:00.000Z')), goesOn(first, post('person+ag_dent', '2026-12-25T12:01:00.000Z'))]).toEqual([false, true, false, false])
})
