import { describe, expect, test } from 'bun:test'
import { fallbackMenu, surfaceMenu, type Click } from '../src/shared/context-menu.js'

const click = (facts: Partial<Click> = {}): Click => ({ isShift: false, isEditable: false, link: null, selected: '', mode: 'board', hasBox: false, ...facts })

describe('a right-click no surface of the app handled', () => {
  test('inside a text box keeps the browser menu, with its spelling fixes', () => {
    expect(fallbackMenu(click({ isEditable: true }))).toEqual({ kind: 'native' })
  })

  test('with Shift held keeps the browser menu, for Inspect', () => {
    expect(fallbackMenu(click({ isShift: true, link: 'https://example.com/' }))).toEqual({ kind: 'native' })
  })

  test('on a link opens the link menu', () => {
    expect(fallbackMenu(click({ link: 'https://example.com/a' }))).toEqual({ kind: 'link', href: 'https://example.com/a' })
  })

  test('on selected text opens a menu that copies it', () => {
    expect(fallbackMenu(click({ selected: 'some words' }))).toEqual({ kind: 'selection', text: 'some words' })
  })

  test('on an empty Board pane offers to write a message and reload', () => {
    expect(fallbackMenu(click({ hasBox: true }))).toEqual({ kind: 'pane', items: ['write', 'reload'] })
    expect(fallbackMenu(click())).toEqual({ kind: 'pane', items: ['reload'] })
  })

  test('on an empty Agents pane offers a new session and reload', () => {
    expect(fallbackMenu(click({ mode: 'agents' }))).toEqual({ kind: 'pane', items: ['new-session', 'reload'] })
  })
})

describe('a right-click on a surface with its own menu', () => {
  test('opens the surface menu', () => {
    expect(surfaceMenu(click())).toBe('own')
  })

  test('leaves a text box inside it, and Shift, to the browser', () => {
    expect(surfaceMenu(click({ isEditable: true }))).toBe('native')
    expect(surfaceMenu(click({ isShift: true }))).toBe('native')
  })

  test('hands a link or selected text inside it to the app menu', () => {
    expect(surfaceMenu(click({ link: 'https://example.com/' }))).toBe('app')
    expect(surfaceMenu(click({ selected: 'words' }))).toBe('app')
  })
})
