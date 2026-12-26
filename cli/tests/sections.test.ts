import { expect, test } from 'bun:test'
import { sectionsOn } from '../src/server/mods.js'

test('a section shows while its mod is on', () => {
  expect(sectionsOn([{ name: 'cmod', isOn: true }, { name: 'oneclaude', isOn: true }, { name: 'anyhost', isOn: false }])).toEqual(['sessions', 'board', 'usage', 'settings', 'log'])
})
